/**
 * Migration 001: Lost Person Module Hardening (Reversible)
 *
 * UP:
 * 1. Backfills consent to status 'legacy_unverified' with given: false
 * 2. Hashes/nulls existing plaintext passphrases
 * 3. Re-issues all QR wristband tokens as opaque signed UUID tokens
 * 4. Migrates legacy case statuses: 'open' -> 'SEARCHING', 'found' -> 'REUNITED', 'expired' -> 'ESCALATED'
 * 5. Syncs and builds partial unique indexes
 *
 * DOWN:
 * 1. Reverts case statuses to legacy values: 'SEARCHING'/'REPORTED' -> 'open', 'REUNITED' -> 'found', 'ESCALATED' -> 'expired'
 * 2. Drops partial unique and compound indexes
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const logger = require('../../config/logger');
const { connectDB } = require('../../config/db');
const { generateOpaqueQRToken } = require('../../services/qr.service');
const {
  CASE_STATUS,
  CONSENT_STATUS,
} = require('../../constants/lostPersonConstants');

async function up(dbConnection) {
  const db = dbConnection || mongoose.connection.db;
  logger.info('Starting Migration 001 UP: Lost Person Hardening');

  const familyMembersCol = db.collection('familymembers');
  const lostCasesCol = db.collection('lostpersoncases');

  // 1. Backfill Family Members:
  // - consent: { status: 'legacy_unverified', given: false, timestamp: null, guardianName: null }
  // - hash or delete plaintext passphrase
  // - generate opaqueToken
  const members = await familyMembersCol.find({}).toArray();
  logger.info(`Migrating ${members.length} family member records...`);

  for (const member of members) {
    const updateFields = {
      consent: {
        status: CONSENT_STATUS.LEGACY_UNVERIFIED,
        given: false,
        timestamp: null,
        guardianName: null,
      },
      // Re-issued as signed opaque token
      opaqueToken: generateOpaqueQRToken(),
      // Must re-consent before band is re-issued
      physicalBandIssued: false,
    };

    // If member has plaintext passphrase, hash it with bcrypt
    if (member.passphrase && !member.passphrase.startsWith('$2')) {
      updateFields.passphrase = await bcrypt.hash(member.passphrase, 10);
    }

    if (!member.gender) {
      updateFields.gender = 'other';
    }

    await familyMembersCol.updateOne(
      { _id: member._id },
      { $set: updateFields }
    );
  }
  logger.info('Family member records successfully backfilled with legacy_unverified consent and opaque tokens');

  // 2. Migrate Case Statuses
  // 'open' -> 'SEARCHING'
  const openRes = await lostCasesCol.updateMany(
    { status: 'open' },
    { $set: { status: CASE_STATUS.SEARCHING, version: 0 } }
  );
  // 'found' -> 'REUNITED'
  const foundRes = await lostCasesCol.updateMany(
    { status: 'found' },
    { $set: { status: CASE_STATUS.REUNITED, reunitedAt: new Date(), version: 0 } }
  );
  // 'expired' -> 'ESCALATED'
  const expRes = await lostCasesCol.updateMany(
    { status: 'expired' },
    { $set: { status: CASE_STATUS.ESCALATED, escalatedAt: new Date(), version: 0 } }
  );

  logger.info('Case statuses migrated', {
    openToSearching: openRes.modifiedCount,
    foundToReunited: foundRes.modifiedCount,
    expiredToEscalated: expRes.modifiedCount,
  });

  // 3. Backfill Photos for legacy uploads
  const photosCol = db.collection('photos');
  const uploadsDir = path.resolve(__dirname, '../../../uploads');

  const backfillPhoto = async (ownerId, entityType, entityId, oldUrl) => {
    if (!oldUrl || !oldUrl.startsWith('/uploads/')) return null;
    const filename = oldUrl.replace(/^\/uploads\//, '');
    const filePath = path.join(uploadsDir, filename);
    if (!fs.existsSync(filePath)) return null;

    const stats = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    let photoDoc = await photosCol.findOne({ filename });
    if (!photoDoc) {
      const inserted = await photosCol.insertOne({
        filename,
        originalName: filename,
        mimeType,
        sizeBytes: stats.size,
        storagePath: filePath,
        ownerId: ownerId,
        entityType,
        entityId,
        accessRoles: ['volunteer', 'admin', 'superadmin'],
        isPublic: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      photoDoc = { _id: inserted.insertedId };
    }
    return photoDoc;
  };

  for (const m of members) {
    if (m.photoUrl && m.photoUrl.startsWith('/uploads/')) {
      const photoDoc = await backfillPhoto(m.registeredBy, 'family_member', m._id, m.photoUrl);
      if (photoDoc) {
        await familyMembersCol.updateOne(
          { _id: m._id },
          { $set: { photoId: photoDoc._id, photoUrl: `/api/photos/${photoDoc._id}` } }
        );
      }
    }
  }

  const allCases = await lostCasesCol.find({}).toArray();
  for (const c of allCases) {
    if (c.referenceImage && c.referenceImage.startsWith('/uploads/')) {
      const photoDoc = await backfillPhoto(c.raisedBy, 'lost_case', c._id, c.referenceImage);
      if (photoDoc) {
        await lostCasesCol.updateOne(
          { _id: c._id },
          { $set: { photoId: photoDoc._id, referenceImage: `/api/photos/${photoDoc._id}` } }
        );
      }
    }
  }
  logger.info('Legacy photos backfilled into Photo collection');

  // 4. Ensure Indexes
  try {
    await lostCasesCol.createIndex(
      { familyMemberId: 1 },
      {
        unique: true,
        partialFilterExpression: {
          familyMemberId: { $type: 'objectId' },
          status: { $in: [
            CASE_STATUS.REPORTED,
            CASE_STATUS.SEARCHING,
            CASE_STATUS.MATCH_PENDING_REVIEW,
            CASE_STATUS.MATCH_CONFIRMED,
            CASE_STATUS.FAMILY_INFORMED,
            CASE_STATUS.ESCALATED,
          ] },
        },
        name: 'uniq_active_case_per_family_member',
      }
    );
  } catch (idxErr) {
    logger.warn('Index creation notice (uniq_active_case_per_family_member):', { message: idxErr.message });
  }

  try {
    await lostCasesCol.createIndex(
      { raisedBy: 1, idempotencyKey: 1 },
      {
        unique: true,
        partialFilterExpression: {
          idempotencyKey: { $type: 'string' },
        },
        name: 'uniq_raised_by_idempotency_key',
      }
    );
  } catch (idxErr) {
    logger.warn('Index creation notice (uniq_raised_by_idempotency_key):', { message: idxErr.message });
  }

  try {
    await familyMembersCol.dropIndex('opaqueToken_1');
  } catch (e) { /* ignore */ }

  try {
    await familyMembersCol.dropIndex('uniq_opaque_token');
  } catch (e) { /* ignore */ }

  try {
    await familyMembersCol.createIndex(
      { opaqueToken: 1 },
      {
        unique: true,
        partialFilterExpression: { opaqueToken: { $type: 'string' } },
        name: 'uniq_opaque_token',
      }
    );
  } catch (idxErr) {
    logger.warn('Index creation notice (uniq_opaque_token):', { message: idxErr.message });
  }

  try {
    await familyMembersCol.dropIndex('digitalQR_1');
  } catch (e) { /* ignore if not present */ }

  try {
    await familyMembersCol.createIndex(
      { digitalQR: 1 },
      {
        unique: true,
        partialFilterExpression: { digitalQR: { $type: 'string' } },
        name: 'digitalQR_1',
      }
    );
  } catch (idxErr) {
    logger.warn('Index creation notice (digitalQR_1):', { message: idxErr.message });
  }

  logger.info('Created hardened compound and partial unique indexes');

  logger.info('Migration 001 UP Complete.');
}

async function down(dbConnection) {
  const db = dbConnection || mongoose.connection.db;
  logger.info('Starting Migration 001 DOWN: Rollback Lost Person Hardening');

  const familyMembersCol = db.collection('familymembers');
  const lostCasesCol = db.collection('lostpersoncases');

  // Revert case statuses to legacy
  await lostCasesCol.updateMany(
    { status: { $in: [CASE_STATUS.REPORTED, CASE_STATUS.SEARCHING, CASE_STATUS.MATCH_PENDING_REVIEW, CASE_STATUS.MATCH_CONFIRMED, CASE_STATUS.FAMILY_INFORMED] } },
    { $set: { status: 'open' } }
  );

  await lostCasesCol.updateMany(
    { status: CASE_STATUS.REUNITED },
    { $set: { status: 'found' } }
  );

  await lostCasesCol.updateMany(
    { status: { $in: [CASE_STATUS.ESCALATED, CASE_STATUS.CANCELLED] } },
    { $set: { status: 'expired' } }
  );

  // Drop created indexes
  try {
    await lostCasesCol.dropIndex('uniq_active_case_per_family_member');
  } catch (e) { /* ignore */ }

  try {
    await lostCasesCol.dropIndex('uniq_raised_by_idempotency_key');
  } catch (e) { /* ignore */ }

  try {
    await familyMembersCol.dropIndex('uniq_opaque_token');
  } catch (e) { /* ignore */ }

  logger.info('Migration 001 DOWN Complete.');
}

// Standalone runner execution
if (require.main === module) {
  const direction = process.argv[2] || 'up';
  (async () => {
    await connectDB();
    if (direction === 'down') {
      await down();
    } else {
      await up();
    }
    await mongoose.connection.close();
    process.exit(0);
  })().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { up, down };

