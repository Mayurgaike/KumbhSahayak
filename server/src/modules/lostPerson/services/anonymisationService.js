/**
 * Anonymisation & Privacy Deletion Service
 *
 * Implements privacy/GDPR scrubbing of personal and biometric data
 * for closed cases after retention period expires, or upon Super Admin request.
 * Preserves aggregated civic-safety metrics (age, gender, zone, timestamps) for NMC reporting.
 */

const fs = require('fs');
const { LostPersonCase, Photo, AuditLog } = require('../../../models');
const {
  CLOSED_CASE_STATUSES,
  AUDIT_ENTITY_TYPE,
  ERROR_CODES,
} = require('../../../constants/lostPersonConstants');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');

/**
 * Anonymizes a lost person case by scrubbing all PII, biometric embeddings, and photo files.
 *
 * @param {string} caseId - ID of the case to anonymize
 * @param {object} actor - User or system executing the anonymisation
 * @param {string} [reason=null] - Reason for anonymisation
 * @param {boolean} [force=false] - If true, bypasses closed status check (superadmin override)
 * @returns {Promise<{ caseId: string, anonymized: boolean, anonymizedAt: Date }>}
 * @throws {AppError} If case not found or is still active without force=true
 */
async function anonymizeCase(caseId, actor, reason = null, force = false) {
  const caseDoc = await LostPersonCase.findById(caseId);
  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found', ERROR_CODES.NOT_FOUND);
  }

  // Idempotent return if already anonymized
  if (caseDoc.isAnonymized) {
    return {
      caseId: caseDoc._id,
      anonymized: true,
      alreadyAnonymized: true,
      anonymizedAt: caseDoc.anonymizedAt,
    };
  }

  // Terminal state check: only closed cases (reunited or cancelled) can be anonymized unless forced
  if (!CLOSED_CASE_STATUSES.includes(caseDoc.status) && !force) {
    throw AppError.badRequest(
      `Cannot anonymize case with active status "${caseDoc.status}". Only closed cases (${CLOSED_CASE_STATUSES.join(', ')}) can be anonymized unless force=true`,
      ERROR_CODES.BAD_REQUEST
    );
  }

  const anonymizedTimestamp = new Date();

  // 1. Scrub physical photo files and Photo records
  const photoIdsToScrub = [];
  if (caseDoc.photoId) {
    photoIdsToScrub.push(caseDoc.photoId);
  }

  const associatedPhotos = await Photo.find({
    $or: [
      { _id: { $in: photoIdsToScrub } },
      { entityType: 'lost_case', entityId: caseDoc._id },
    ],
  });

  for (const photo of associatedPhotos) {
    if (photo.storagePath && photo.storagePath !== 'SCRUBBED') {
      try {
        if (fs.existsSync(photo.storagePath)) {
          await fs.promises.unlink(photo.storagePath);
          logger.info('Purged physical photo file for anonymized case', {
            photoId: photo._id,
            path: photo.storagePath,
          });
        }
      } catch (fileErr) {
        logger.warn('Failed to delete physical photo file during anonymisation', {
          photoId: photo._id,
          error: fileErr.message,
        });
      }
    }

    photo.storagePath = 'SCRUBBED';
    photo.originalName = 'SCRUBBED';
    photo.isAnonymized = true;
    photo.anonymizedAt = anonymizedTimestamp;
    await photo.save();
  }

  // 2. Scrub referenceImage file if present on disk
  if (caseDoc.referenceImage && fs.existsSync(caseDoc.referenceImage)) {
    try {
      await fs.promises.unlink(caseDoc.referenceImage);
    } catch (refErr) {
      logger.warn('Failed to delete referenceImage file during anonymisation', {
        error: refErr.message,
      });
    }
  }

  // 3. Scrub PII from case document while preserving statistical fields (age, gender, zone, dates)
  caseDoc.name = '[ANONYMIZED]';
  caseDoc.contactPhone = null;
  caseDoc.clothingDescription = null;
  caseDoc.referenceImage = null;
  caseDoc.photoId = null;
  caseDoc.faceEmbeddings = [];
  if (caseDoc.lastSeenLocation) {
    caseDoc.lastSeenLocation.description = null;
  }
  caseDoc.isAnonymized = true;
  caseDoc.anonymizedAt = anonymizedTimestamp;
  caseDoc.anonymizedBy = actor?._id || actor?.id || null;

  await caseDoc.save();

  logger.info('Lost person case successfully anonymized', {
    caseId: caseDoc._id,
    forced: Boolean(force),
    anonymizedBy: caseDoc.anonymizedBy,
  });

  // 4. Record immutable audit log
  try {
    await AuditLog.create({
      entityType: AUDIT_ENTITY_TYPE.CASE,
      entityId: caseDoc._id,
      action: 'ANONYMIZE_CASE',
      actorId: actor?._id || actor?.id || null,
      actorRole: actor?.role || 'superadmin',
      reason: reason || 'GDPR/Privacy data retention anonymisation',
      metadata: {
        caseId: caseDoc._id,
        forced: Boolean(force),
        photosScrubbed: associatedPhotos.length,
      },
      timestamp: anonymizedTimestamp,
    });
  } catch (auditErr) {
    logger.warn('Failed to record anonymisation in AuditLog', { error: auditErr.message });
  }

  return {
    caseId: caseDoc._id,
    anonymized: true,
    anonymizedAt: anonymizedTimestamp,
  };
}

module.exports = {
  anonymizeCase,
};
