/**
 * Handover Verification Service
 * Secures the physical reunion of a lost child/person with their verified guardian.
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { LostPersonCase, FoundPerson, MatchCandidate } = require('../../../models');
const {
  CASE_STATUS,
  CUSTODY_ACTION,
  ERROR_CODES,
  MATCH_STATUS,
} = require('../../../constants/lostPersonConstants');
const { transition } = require('../stateMachine/caseStateMachine');
const { recordCustodyAction } = require('./custodyService');
const config = require('../../../common/config/appConfig');
const AppError = require('../../../common/errors/AppError');
const logger = require('../../../config/logger');

/**
 * Generates a cryptographically random 6-digit handover OTP and stores its bcrypt hash.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @returns {Promise<{ plainOtp: string, expiresAt: Date }>}
 */
async function generateHandoverOtp(caseId) {
  const caseDoc = await LostPersonCase.findById(caseId);
  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found', ERROR_CODES.NOT_FOUND);
  }

  // Generate cryptographically secure 6-digit numeric OTP
  const plainOtp = crypto.randomInt(100000, 1000000).toString();
  const hash = await bcrypt.hash(plainOtp, 10);
  const expiresAt = new Date(Date.now() + config.handover.otpExpiryMinutes * 60 * 1000);

  caseDoc.handoverCodeHash = hash;
  caseDoc.handoverCodeExpires = expiresAt;
  caseDoc.handoverAttempts = 0;
  await caseDoc.save();

  logger.info('Generated secure handover OTP', {
    caseId: caseDoc._id,
    expiresAt,
  });

  return { plainOtp, expiresAt };
}

/**
 * Verifies guardian OTP entered by an authorized volunteer or officer at reunion.
 *
 * @param {string|import('mongoose').Types.ObjectId} caseId
 * @param {string} enteredOtp - 6-digit string
 * @param {object} actor - { id, role, ipAddress, userAgent }
 * @param {string} [notes] - Custody reunion notes
 * @returns {Promise<import('mongoose').Document>}
 */
async function verifyHandoverOtp(caseId, enteredOtp, actor, notes = null) {
  const caseDoc = await LostPersonCase.findById(caseId)
    .select('+handoverCodeHash +handoverCodeExpires +handoverAttempts');

  if (!caseDoc) {
    throw AppError.notFound('Lost person case not found', ERROR_CODES.NOT_FOUND);
  }

  // Handover code verification requires case to be in FAMILY_INFORMED state
  if (caseDoc.status !== CASE_STATUS.FAMILY_INFORMED) {
    throw AppError.badRequest(
      `Cannot verify handover: case must be in FAMILY_INFORMED state (current status: "${caseDoc.status}")`,
      ERROR_CODES.INVALID_TRANSITION
    );
  }

  // Check attempt threshold (rate-limiting brute-force attempts)
  if (caseDoc.handoverAttempts >= config.handover.maxAttempts) {
    throw AppError.badRequest(
      `Maximum OTP attempts exceeded (${config.handover.maxAttempts}). A new handover code must be issued.`,
      ERROR_CODES.MAX_OTP_ATTEMPTS
    );
  }

  // Check code expiration
  if (!caseDoc.handoverCodeExpires || caseDoc.handoverCodeExpires < new Date()) {
    throw AppError.badRequest(
      'Handover OTP code has expired. Please request a new code.',
      ERROR_CODES.OTP_EXPIRED
    );
  }

  // Verify bcrypt hash
  const isValid = await bcrypt.compare(enteredOtp, caseDoc.handoverCodeHash);
  if (!isValid) {
    caseDoc.handoverAttempts = (caseDoc.handoverAttempts || 0) + 1;
    await caseDoc.save();

    const remaining = config.handover.maxAttempts - caseDoc.handoverAttempts;
    throw AppError.badRequest(
      `Invalid handover code. ${remaining > 0 ? remaining : 0} attempts remaining before temporary lockout.`,
      ERROR_CODES.INVALID_OTP,
      { attemptsRemaining: remaining }
    );
  }

  // OTP verified successfully: transition to REUNITED
  caseDoc.handoverCodeHash = null;
  caseDoc.handoverCodeExpires = null;
  caseDoc.handoverAttempts = 0;
  caseDoc.reunitedAt = new Date();

  await transition(
    caseDoc,
    CASE_STATUS.REUNITED,
    actor,
    `Handover OTP verified successfully by ${actor.role} ${actor.id}`
  );

  // If case is linked to a confirmed match with a FoundPerson, mark FoundPerson as handed_over
  const confirmedMatch = await MatchCandidate.findOne({
    caseId: caseDoc._id,
    status: MATCH_STATUS.CONFIRMED,
  });

  if (confirmedMatch?.foundPersonId) {
    await FoundPerson.findByIdAndUpdate(confirmedMatch.foundPersonId, {
      status: 'handed_over',
    });

    // Record custody reunion log
    await recordCustodyAction({
      caseId: caseDoc._id,
      foundPersonId: confirmedMatch.foundPersonId,
      handlerId: actor.id,
      custodyLocation: 'Reunion Station / Help Desk',
      action: CUSTODY_ACTION.REUNION,
      notes: notes || 'Physical custody successfully restored to guardian after OTP verification',
    });
  }

  logger.info('Case successfully closed with verified reunion', {
    caseId: caseDoc._id,
    reunitedAt: caseDoc.reunitedAt,
  });

  return caseDoc;
}

module.exports = {
  generateHandoverOtp,
  verifyHandoverOtp,
};

