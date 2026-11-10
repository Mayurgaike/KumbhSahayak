/**
 * Smart Kumbh Mela Platform — Data Integrity & Invariant Checker (Nashik 2027)
 *
 * Verifies system-wide security, privacy, and data consistency invariants:
 * 1. Zero plaintext passphrases (all must be bcrypt hashed).
 * 2. Zero duplicate active cases per family member.
 * 3. State machine status invariants (terminal timestamps, valid enums).
 * 4. Zero orphan match candidates.
 * 5. Photo storage integrity (valid disk files or scrubbed status).
 * 6. QR wristband token security (HMAC opaque token format).
 */

require('dotenv').config();
const fs = require('fs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const {
  FamilyMember,
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  Photo,
} = require('../models');
const {
  CASE_STATUS,
  ACTIVE_CASE_STATUSES,
} = require('../constants/lostPersonConstants');
const logger = require('../config/logger');

async function runIntegrityCheck() {
  await connectDB();
  logger.info('====================================================');
  logger.info('🔍 RUNNING SMART KUMBH MELA 2027 INTEGRITY AUDIT');
  logger.info('====================================================');

  const results = [];

  function recordResult(invariant, status, message, details = null) {
    results.push({ invariant, status, message, details });
    const symbol = status === 'PASSED' ? '✅' : '❌';
    logger.info(`${symbol} [${status}] ${invariant}: ${message}`);
    if (details && status === 'FAILED') {
      logger.error('Details:', details);
    }
  }

  try {
    // 1. Passphrase Hashing Check
    const membersWithPassphrase = await FamilyMember.find({
      passphraseHash: { $exists: true, $ne: null },
    }).select('name passphraseHash');

    let plaintextCount = 0;
    for (const member of membersWithPassphrase) {
      if (!member.passphraseHash || !member.passphraseHash.startsWith('$2')) {
        plaintextCount++;
      }
    }
    if (plaintextCount === 0) {
      recordResult(
        'Passphrase Hashing',
        'PASSED',
        `All ${membersWithPassphrase.length} passphrase(s) are securely bcrypt hashed (zero plaintext)`
      );
    } else {
      recordResult(
        'Passphrase Hashing',
        'FAILED',
        `Found ${plaintextCount} unhashed plaintext passphrase(s)!`
      );
    }

    // 2. Duplicate Active Cases Check
    const activeCaseDups = await LostPersonCase.aggregate([
      { $match: { status: { $in: ACTIVE_CASE_STATUSES }, familyMemberId: { $ne: null } } },
      { $group: { _id: '$familyMemberId', count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]);

    if (activeCaseDups.length === 0) {
      recordResult(
        'Active Case Uniqueness',
        'PASSED',
        'Zero duplicate active cases detected across all attendees'
      );
    } else {
      recordResult(
        'Active Case Uniqueness',
        'FAILED',
        `Detected ${activeCaseDups.length} attendee(s) with multiple concurrent active cases!`,
        activeCaseDups
      );
    }

    // 3. State Invariants Check
    const cases = await LostPersonCase.find({}).select('status reunitedAt escalatedAt isAnonymized');
    let invalidStatuses = 0;
    let missingReunitedTime = 0;
    let missingEscalatedTime = 0;

    const validStatuses = Object.values(CASE_STATUS);
    for (const c of cases) {
      if (!validStatuses.includes(c.status)) {
        invalidStatuses++;
      }
      if (c.status === CASE_STATUS.REUNITED && !c.reunitedAt) {
        missingReunitedTime++;
      }
      if (c.status === CASE_STATUS.ESCALATED && !c.escalatedAt) {
        missingEscalatedTime++;
      }
    }

    if (invalidStatuses === 0 && missingReunitedTime === 0 && missingEscalatedTime === 0) {
      recordResult(
        'State Machine Invariants',
        'PASSED',
        `All ${cases.length} cases satisfy state invariants and required resolution timestamps`
      );
    } else {
      recordResult(
        'State Machine Invariants',
        'FAILED',
        `Violations: invalidStatuses=${invalidStatuses}, missingReunitedTime=${missingReunitedTime}, missingEscalatedTime=${missingEscalatedTime}`
      );
    }

    // 4. Orphan Match Candidates Check
    const candidates = await MatchCandidate.find({}).select('caseId foundPersonId');
    let orphanCandidates = 0;
    for (const cand of candidates) {
      const [caseExists, foundExists] = await Promise.all([
        LostPersonCase.exists({ _id: cand.caseId }),
        FoundPerson.exists({ _id: cand.foundPersonId }),
      ]);
      if (!caseExists || !foundExists) {
        orphanCandidates++;
      }
    }

    if (orphanCandidates === 0) {
      recordResult(
        'Match Referential Integrity',
        'PASSED',
        `All ${candidates.length} match candidate(s) have valid case and found person parents`
      );
    } else {
      recordResult(
        'Match Referential Integrity',
        'FAILED',
        `Found ${orphanCandidates} orphan match candidate(s)`
      );
    }

    // 5. Photo Storage & GDPR Scrubbing Invariant
    const photos = await Photo.find({}).select('storagePath isAnonymized');
    let missingFiles = 0;
    for (const photo of photos) {
      if (photo.isAnonymized || photo.storagePath === 'SCRUBBED') {
        continue;
      }
      if (!photo.storagePath || !fs.existsSync(photo.storagePath)) {
        missingFiles++;
      }
    }

    if (missingFiles === 0) {
      recordResult(
        'Photo Storage & Privacy Integrity',
        'PASSED',
        `All ${photos.length} photo record(s) exist on disk or are securely anonymized/scrubbed`
      );
    } else {
      recordResult(
        'Photo Storage & Privacy Integrity',
        'FAILED',
        `Found ${missingFiles} missing active photo file(s) on disk`
      );
    }

    // 6. Opaque QR Wristband Security Invariant
    const membersWithQr = await FamilyMember.find({
      $or: [
        { opaqueToken: { $exists: true, $ne: null } },
        { digitalQR: { $exists: true, $ne: null } },
      ],
    }).select('opaqueToken digitalQR');

    let invalidQrTokens = 0;
    for (const m of membersWithQr) {
      const token = m.opaqueToken || m.digitalQR;
      if (!token || typeof token !== 'string') {
        invalidQrTokens++;
        continue;
      }
      const parts = token.split('.');
      if (parts.length !== 2 || parts[0].length < 32 || parts[1].length < 16) {
        invalidQrTokens++;
      }
    }

    if (invalidQrTokens === 0) {
      recordResult(
        'Opaque QR Wristband Format',
        'PASSED',
        `All ${membersWithQr.length} wristband(s) use tamper-resistant HMAC opaque tokens (<uuid>.<signature>)`
      );
    } else {
      recordResult(
        'Opaque QR Wristband Format',
        'FAILED',
        `Found ${invalidQrTokens} wristband token(s) that are not signed HMAC opaque tokens`
      );
    }

    // Summary
    const failedCount = results.filter((r) => r.status === 'FAILED').length;
    logger.info('====================================================');
    if (failedCount === 0) {
      logger.info(`🎉 INTEGRITY AUDIT PASSED: 100% compliant across ${results.length} security invariants.`);
      return true;
    } else {
      logger.error(`⚠️ INTEGRITY AUDIT FAILED: ${failedCount} violation(s) detected.`);
      return false;
    }
  } finally {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  runIntegrityCheck()
    .then((success) => process.exit(success ? 0 : 1))
    .catch((err) => {
      console.error('Integrity check crashed:', err);
      process.exit(1);
    });
}

module.exports = {
  runIntegrityCheck,
};
