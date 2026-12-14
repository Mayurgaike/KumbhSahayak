/**
 * Match Review Service
 * Manages human verification, operator concurrency locks with heartbeats, and confirmation flows.
 */

const { MatchCandidate, LostPersonCase } = require('../../../models');
const {
  MATCH_STATUS,
  CASE_STATUS,
  ERROR_CODES,
  SOCKET_EVENTS,
} = require('../../../constants/lostPersonConstants');
const { transition } = require('../stateMachine/caseStateMachine');
const { generateHandoverOtp } = require('./handoverService');
const { enqueueMatchNotification } = require('./notificationService');
const config = require('../../../common/config/appConfig');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');
const { getIO } = require('../../../sockets');

/**
 * Acquires exclusive reviewer lock on a candidate match (30s default).
 * Prevents dual operators in the control room from reviewing the same match simultaneously.
 *
 * @param {string|import('mongoose').Types.ObjectId} matchId
 * @param {string} userId - Reviewing operator ID
 * @returns {Promise<import('mongoose').Document>}
 */
async function acquireReviewerLock(matchId, userId) {
  const operatorId = typeof userId === 'object' && userId !== null
    ? (userId._id || userId.id).toString()
    : String(userId);

  const now = new Date();
  const lockTimeoutSeconds = config.caseLifecycle.reviewerLockTimeoutSeconds || 30;
  const lockedUntil = new Date(now.getTime() + lockTimeoutSeconds * 1000);

  // Atomic lock acquisition: only claims if unlocked, lock expired, or already locked by same user
  const candidate = await MatchCandidate.findOneAndUpdate(
    {
      _id: matchId,
      $or: [
        { lockedBy: null },
        { lockedUntil: { $lte: now } },
        { lockedBy: operatorId },
      ],
    },
    {
      $set: {
        lockedBy: operatorId,
        lockedAt: now,
        lockedUntil,
      },
    },
    { new: true }
  );

  if (!candidate) {
    const existing = await MatchCandidate.findById(matchId);
    if (!existing) {
      throw AppError.notFound('Match candidate record not found');
    }
    throw AppError.conflict(
      'This match candidate is currently locked and being reviewed by another operator.',
      ERROR_CODES.REVIEWER_LOCKED,
      { lockedUntil: existing.lockedUntil }
    );
  }

  logger.info('Acquired reviewer lock on candidate', {
    matchId,
    userId: operatorId,
    lockedUntil: candidate.lockedUntil,
  });

  return candidate;
}

/**
 * Extends the reviewer lock by 30 seconds while the modal is open.
 *
 * @param {string|import('mongoose').Types.ObjectId} matchId
 * @param {string} userId
 * @returns {Promise<{ lockedUntil: Date }>}
 */
async function renewReviewerHeartbeat(matchId, userId) {
  const operatorId = typeof userId === 'object' && userId !== null
    ? (userId._id || userId.id).toString()
    : String(userId);

  const candidate = await MatchCandidate.findById(matchId);
  if (!candidate) {
    throw AppError.notFound('Match candidate record not found');
  }

  if (!candidate.lockedBy || candidate.lockedBy.toString() !== operatorId) {
    throw AppError.forbidden('Cannot renew lock heartbeat: lock not owned or already expired');
  }

  candidate.lockedUntil = new Date(Date.now() + config.caseLifecycle.reviewerLockTimeoutSeconds * 1000);
  await candidate.save();

  return { lockedUntil: candidate.lockedUntil };
}

/**
 * Releases reviewer lock voluntarily when modal closes.
 *
 * @param {string|import('mongoose').Types.ObjectId} matchId
 * @param {string} userId
 */
async function releaseReviewerLock(matchId, userId) {
  const operatorId = typeof userId === 'object' && userId !== null
    ? (userId._id || userId.id).toString()
    : String(userId);

  const candidate = await MatchCandidate.findById(matchId);
  if (candidate && candidate.lockedBy?.toString() === operatorId) {
    candidate.lockedBy = null;
    candidate.lockedAt = null;
    candidate.lockedUntil = null;
    await candidate.save();
  }
}

/**
 * Confirms a match after human visual verification.
 * Transitions candidate -> CONFIRMED, case -> MATCH_CONFIRMED, and generates handover OTP.
 *
 * @param {string|import('mongoose').Types.ObjectId} matchId
 * @param {object} actor - { id, role, ipAddress, userAgent }
 * @param {string} [notes] - Review notes
 * @returns {Promise<{ candidate: object, caseDoc: object, plainOtp: string }>}
 */
async function confirmMatch(matchId, actor, notes = null) {
  const candidate = await MatchCandidate.findById(matchId);
  if (!candidate) {
    throw AppError.notFound('Match candidate record not found');
  }

  if (candidate.status !== MATCH_STATUS.PENDING_REVIEW) {
    throw AppError.badRequest(`Cannot confirm match with status "${candidate.status}"`);
  }

  candidate.status = MATCH_STATUS.CONFIRMED;
  candidate.reviewedBy = actor.id;
  candidate.reviewedAt = new Date();
  candidate.reviewNotes = notes;
  candidate.lockedBy = null;
  candidate.lockedUntil = null;
  await candidate.save();

  const caseDoc = await LostPersonCase.findById(candidate.caseId);
  if (!caseDoc) {
    throw AppError.notFound('Associated lost person case not found');
  }

  // If case is still in an earlier active state, transition to MATCH_PENDING_REVIEW first
  if ([CASE_STATUS.SEARCHING, CASE_STATUS.ESCALATED, CASE_STATUS.REPORTED].includes(caseDoc.status)) {
    await transition(
      caseDoc,
      CASE_STATUS.MATCH_PENDING_REVIEW,
      actor,
      `Match review initiated for candidate ${candidate._id}`
    );
  }

  // Execute transition: MATCH_PENDING_REVIEW -> MATCH_CONFIRMED
  await transition(
    caseDoc,
    CASE_STATUS.MATCH_CONFIRMED,
    actor,
    `Match confirmed by ${actor.role} ${actor.id} (${candidate.confidenceScore}% confidence)`
  );

  // Generate secure handover OTP for the guardian
  const { plainOtp } = await generateHandoverOtp(caseDoc._id);

  // Transition MATCH_CONFIRMED -> FAMILY_INFORMED so guardian handover OTP is immediately verifiable
  await transition(
    caseDoc,
    CASE_STATUS.FAMILY_INFORMED,
    actor,
    'Handover OTP generated and guardian alert queued'
  );

  // Queue deduplicated guardian alert (best-effort)
  if (caseDoc.contactPhone) {
    try {
      await enqueueMatchNotification({
        caseId: caseDoc._id,
        matchId: candidate._id,
        recipientPhone: caseDoc.contactPhone,
        recipientUserId: caseDoc.raisedBy || null,
        plainOtp,
        childName: caseDoc.name || 'Your family member',
        location: caseDoc.lastSeenLocation?.description || 'Help Booth',
      });
    } catch (notifyErr) {
      logger.warn('Failed to enqueue match notification', { error: notifyErr.message });
    }
  }

  // Emit real-time confirmation event
  try {
    const io = getIO();
    io.to('control_room').emit(SOCKET_EVENTS.MATCH_CONFIRMED, {
      matchId: candidate._id,
      caseId: caseDoc._id,
      confirmedBy: actor.id,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    logger.warn('Socket emit failed for match:confirmed', { error: err.message });
  }

  return { candidate, caseDoc, plainOtp };
}

/**
 * Rejects a false positive match.
 * Transitions candidate -> REJECTED.
 * If no other pending review candidates remain, transitions case back to SEARCHING (or ESCALATED).
 *
 * @param {string|import('mongoose').Types.ObjectId} matchId
 * @param {object} actor - { id, role, ipAddress, userAgent }
 * @param {string} reason - Rejection reason
 * @returns {Promise<{ candidate: object, caseDoc: object }>}
 */
async function rejectMatch(matchId, actor, reason) {
  if (!reason) {
    throw AppError.badRequest('Rejection reason is required');
  }

  const candidate = await MatchCandidate.findById(matchId);
  if (!candidate) {
    throw AppError.notFound('Match candidate record not found');
  }

  candidate.status = MATCH_STATUS.REJECTED;
  candidate.reviewedBy = actor.id;
  candidate.reviewedAt = new Date();
  candidate.reviewNotes = reason;
  candidate.lockedBy = null;
  candidate.lockedUntil = null;
  await candidate.save();

  const caseDoc = await LostPersonCase.findById(candidate.caseId);
  if (!caseDoc) {
    throw AppError.notFound('Associated lost person case not found');
  }

  // Check if other candidates remain pending review for this case
  const remainingPending = await MatchCandidate.countDocuments({
    caseId: caseDoc._id,
    status: MATCH_STATUS.PENDING_REVIEW,
  });

  if (remainingPending === 0 && caseDoc.status === CASE_STATUS.MATCH_PENDING_REVIEW) {
    // If case was previously escalated, return to ESCALATED; otherwise return to SEARCHING
    const targetState = caseDoc.escalatedAt ? CASE_STATUS.ESCALATED : CASE_STATUS.SEARCHING;
    await transition(
      caseDoc,
      targetState,
      actor,
      `Match rejected as false positive: ${reason}. Returned to active search.`
    );
  }

  return { candidate, caseDoc };
}

module.exports = {
  acquireReviewerLock,
  renewReviewerHeartbeat,
  releaseReviewerLock,
  confirmMatch,
  rejectMatch,
};

