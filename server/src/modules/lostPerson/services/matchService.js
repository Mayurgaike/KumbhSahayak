/**
 * Face Match Execution Service
 * Dispatches probe embeddings to the Python FastAPI vector engine and persists candidates.
 */

const {
  MatchCandidate,
  LostPersonCase,
  FoundPerson,
  SystemConfig,
} = require('../../../models');
const {
  CASE_STATUS,
  MATCH_STATUS,
  SOCKET_EVENTS,
  DEFAULT_CONFIG,
} = require('../../../constants/lostPersonConstants');
const { transition } = require('../stateMachine/caseStateMachine');
const config = require('../../../common/config/appConfig');
const logger = require('../../../config/logger');
const { getIO } = require('../../../sockets');

/**
 * Fetches dynamic matching thresholds from SystemConfig (or fallback to app config).
 *
 * @returns {Promise<{ high: number, low: number }>}
 */
async function getThresholds() {
  try {
    const sysConfig = await SystemConfig.findOne().sort({ updatedAt: -1 });
    if (sysConfig) {
      return {
        high: sysConfig.matchingThresholdHigh || config.matching.thresholdHigh,
        low: sysConfig.matchingThresholdLow || config.matching.thresholdLow,
      };
    }
  } catch (err) {
    logger.warn('Could not read SystemConfig, falling back to static config', { error: err.message });
  }

  return {
    high: config.matching.thresholdHigh,
    low: config.matching.thresholdLow,
  };
}

/**
 * Calculates Euclidean distance between two 128D vectors natively in Node.js.
 */
function calculateEuclideanDistance(vecA, vecB) {
  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    const diff = vecA[i] - vecB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Standard calibrated confidence formula (matching dlib ResNet curve).
 * - Distance <= 0.60: 75% to 100%
 * - Distance > 0.60: 75% down to 0%
 */
function calculateVectorConfidence(distance) {
  if (distance <= 0.60) {
    return Math.round((75.0 + ((0.60 - distance) / 0.60) * 25.0) * 100) / 100;
  }
  return Math.max(0, Math.round((75.0 - ((distance - 0.60) / 0.60) * 75.0) * 100) / 100);
}

/**
 * Attribute-based demographic similarity matcher (for operational use without external AI service).
 * Compares:
 * 1. Gender compatibility (30%)
 * 2. Age proximity (35%)
 * 3. Sector / Zone Proximity (25%)
 * 4. Name / Clothing keyword overlap (10%)
 */
function calculateAttributeConfidence(probeEntity, candidateEntity) {
  let score = 0;
  if (!probeEntity || !candidateEntity) return 50.0;

  // 1. Gender compatibility (30 points)
  const probeGender = String(probeEntity.gender || '').toLowerCase();
  const candGender = String(candidateEntity.gender || '').toLowerCase();
  if (probeGender && candGender) {
    if (probeGender === candGender) {
      score += 30;
    } else if (probeGender === 'other' || candGender === 'other') {
      score += 15;
    }
  } else {
    score += 15;
  }

  // 2. Age proximity (35 points max)
  const probeAge = Number(probeEntity.age ?? probeEntity.estimatedAge);
  const candAge = Number(candidateEntity.age ?? candidateEntity.estimatedAge);
  if (!isNaN(probeAge) && !isNaN(candAge) && probeAge > 0 && candAge > 0) {
    const ageDiff = Math.abs(probeAge - candAge);
    if (ageDiff === 0) {
      score += 35;
    } else if (ageDiff <= 1) {
      score += 30;
    } else if (ageDiff <= 3) {
      score += 20;
    } else if (ageDiff <= 5) {
      score += 10;
    }
  } else {
    score += 15;
  }

  // 3. Sector / Zone Proximity (25 points max)
  const probeZone = String(probeEntity.matchedZone || probeEntity.currentCustodyPoint || probeEntity.zoneId || '');
  const candZone = String(candidateEntity.matchedZone || candidateEntity.currentCustodyPoint || candidateEntity.zoneId || '');
  if (probeZone && candZone && probeZone === candZone) {
    score += 25;
  } else {
    const probeDesc = String(probeEntity.lastSeenLocation?.description || probeEntity.location?.description || '').toLowerCase();
    const candDesc = String(candidateEntity.lastSeenLocation?.description || candidateEntity.location?.description || '').toLowerCase();
    if (probeDesc && candDesc && (probeDesc.includes(candDesc) || candDesc.includes(probeDesc))) {
      score += 20;
    } else {
      score += 10;
    }
  }

  // 4. Name / Clothing keyword overlap (10 points max)
  const probeText = `${probeEntity.name || ''} ${probeEntity.clothingDescription || ''} ${probeEntity.description || ''}`.toLowerCase();
  const candText = `${candidateEntity.name || ''} ${candidateEntity.clothingDescription || ''} ${candidateEntity.description || ''}`.toLowerCase();
  if (probeText.trim() && candText.trim()) {
    const probeWords = probeText.split(/\s+/).filter(w => w.length > 3);
    const matches = probeWords.filter(w => candText.includes(w));
    if (matches.length > 0) {
      score += Math.min(10, matches.length * 5);
    }
  }

  return Math.min(100, Math.round(score * 100) / 100);
}

/**
 * Compares probe against candidates locally without external AI service.
 */
function compareProbeAgainstCandidatesLocally(probeEmbedding, candidates, highThreshold, lowThreshold, targetEntity) {
  const results = [];

  for (const candidate of candidates) {
    let confidence = 0;
    let distance = 0;

    const candEmbedding = candidate.embedding;
    if (
      probeEmbedding &&
      Array.isArray(probeEmbedding) &&
      probeEmbedding.length === 128 &&
      candEmbedding &&
      Array.isArray(candEmbedding) &&
      candEmbedding.length === 128
    ) {
      // Vector comparison mode
      distance = calculateEuclideanDistance(probeEmbedding, candEmbedding);
      confidence = calculateVectorConfidence(distance);
    } else {
      // Attribute / Demographic comparison mode
      confidence = calculateAttributeConfidence(targetEntity, candidate);
      distance = Math.round((1 - confidence / 100) * 100) / 100;
    }

    let band = 'LOW';
    if (confidence >= highThreshold) {
      band = 'HIGH';
    } else if (confidence >= lowThreshold) {
      band = 'WEAK';
    }

    results.push({
      id: candidate.id,
      distance: Math.round(distance * 10000) / 10000,
      confidence,
      band,
    });
  }

  results.sort((a, b) => b.confidence - a.confidence);
  return results;
}

/**
 * Calls FastAPI AI service if enabled, or falls back seamlessly to the built-in standalone matcher.
 *
 * @param {Array<number>} probeEmbedding - 128D float array
 * @param {Array<{ id: string, embedding: Array<number> }>} candidates
 * @param {number} highThreshold
 * @param {number} lowThreshold
 * @param {object} [targetEntity=null]
 * @returns {Promise<Array<{ id: string, distance: number, confidence: number, band: string }>>}
 */
async function callFastApiCompare(probeEmbedding, candidates, highThreshold, lowThreshold, targetEntity = null) {
  if (!candidates || candidates.length === 0) {
    return [];
  }

  // If external AI service is configured and enabled, try it first
  if (config.enableExternalAiService) {
    try {
      const endpoint = `${config.fastapiServiceUrl}/api/v1/faces/compare`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Service-Key': config.internalServiceKey,
        },
        body: JSON.stringify({
          probe_embedding: probeEmbedding,
          candidates,
          high_threshold: highThreshold,
          low_threshold: lowThreshold,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.matches || [];
      }
    } catch (err) {
      logger.info('External AI service unavailable, using built-in standalone matcher', { reason: err.message });
    }
  }

  // Standalone matching (pure Node.js vector & demographic engine)
  return compareProbeAgainstCandidatesLocally(probeEmbedding, candidates, highThreshold, lowThreshold, targetEntity);
}

/**
 * Executes biometric matching for a given sighting source and manages candidate lifecycle.
 *
 * @param {import('../sightingSources/SightingSource')} sightingSourceInstance
 * @param {any} targetEntityIdOrDoc
 * @returns {Promise<{ processedCandidates: number, matchCandidatesCreated: number }>}
 */
async function processMatchingForSource(sightingSourceInstance, targetEntityIdOrDoc) {
  const { probeEmbedding, candidates, targetEntity } = await sightingSourceInstance.prepareMatching(targetEntityIdOrDoc);

  if (!candidates || candidates.length === 0) {
    logger.info('No candidates available for vector comparison');
    return { processedCandidates: 0, matchCandidatesCreated: 0 };
  }

  const { high: thresholdHigh, low: thresholdLow } = await getThresholds();
  const matches = await callFastApiCompare(probeEmbedding, candidates, thresholdHigh, thresholdLow, targetEntity);

  let matchCandidatesCreated = 0;

  for (const match of matches) {
    // Only persist candidates that meet at least the low/weak threshold
    if (match.band === 'LOW') {
      continue;
    }

    let caseId = null;
    let foundPersonId = null;

    if (sightingSourceInstance.getSourceType() === 'lost_report') {
      caseId = targetEntity._id;
      foundPersonId = match.id;
    } else {
      // found_person or camera or manual
      caseId = match.id;
      foundPersonId = targetEntity?._id || null;
    }

    if (!caseId) continue;

    // Deduplicate: upsert candidate record (unique compound index caseId + foundPersonId)
    const updatePayload = {
      sourceType: sightingSourceInstance.getSourceType(),
      confidenceScore: match.confidence,
      band: match.band,
      updatedAt: new Date(),
    };

    const candidateDoc = await MatchCandidate.findOneAndUpdate(
      { caseId, foundPersonId: foundPersonId || null },
      {
        $set: updatePayload,
        $setOnInsert: {
          caseId,
          foundPersonId: foundPersonId || null,
          status: MATCH_STATUS.PENDING_REVIEW,
          createdAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    matchCandidatesCreated++;

    // High confidence matches trigger MATCH_PENDING_REVIEW transition on the case
    if (match.band === 'HIGH') {
      const lostCase = await LostPersonCase.findById(caseId);
      if (lostCase && [CASE_STATUS.SEARCHING, CASE_STATUS.ESCALATED, CASE_STATUS.REPORTED].includes(lostCase.status)) {
        await transition(
          lostCase,
          CASE_STATUS.MATCH_PENDING_REVIEW,
          { id: 'system_ai_matching', role: 'system' },
          `Biometric face match identified with ${match.confidence}% confidence`
        );

        // Emit real-time notification to control room
        try {
          const io = getIO();
          io.to('control_room').emit(SOCKET_EVENTS.MATCH_PENDING_REVIEW, {
            caseId: lostCase._id,
            matchCandidateId: candidateDoc._id,
            confidenceScore: match.confidence,
            sourceType: sightingSourceInstance.getSourceType(),
            timestamp: new Date().toISOString(),
          });
        } catch (socketErr) {
          logger.warn('Socket emit failed for match_pending_review', { error: socketErr.message });
        }
      }
    }
  }

  logger.info('Matching batch completed', {
    sourceType: sightingSourceInstance.getSourceType(),
    totalEvaluated: candidates.length,
    candidatesStored: matchCandidatesCreated,
  });

  return {
    processedCandidates: candidates.length,
    matchCandidatesCreated,
  };
}

module.exports = {
  getThresholds,
  callFastApiCompare,
  processMatchingForSource,
};

