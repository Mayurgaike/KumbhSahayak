require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const http = require('http');
const express = require('express');

const { connectDB } = require('../src/config/db');
const {
  SystemConfig,
  AuditLog,
  LostPersonCase,
  Photo,
  User,
} = require('../src/models');
const {
  ROLES,
  CASE_STATUS,
  AUDIT_ENTITY_TYPE,
  ERROR_CODES,
} = require('../src/constants/lostPersonConstants');
const { generateAccessToken } = require('../src/services/token.service');
const lostPersonModuleRoutes = require('../src/modules/lostPerson/routes');
const errorHandler = require('../src/middleware/errorHandler');
const { runRetentionCycle } = require('../src/modules/lostPerson/workers/retentionWorker');

function setupTestServer() {
  const app = express();
  app.use(express.json());
  app.use('/api', lostPersonModuleRoutes);
  app.use(errorHandler);

  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const port = server.address().port;
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}/api`,
      });
    });
  });
}

test('Task 8.1: Super Admin SystemConfig API & Cross-Field Validation', async (t) => {
  await connectDB();
  const { server, baseUrl } = await setupTestServer();

  const superadminId = new mongoose.Types.ObjectId();
  const volunteerId = new mongoose.Types.ObjectId();

  const superadminToken = generateAccessToken({ _id: superadminId, role: ROLES.SUPERADMIN });
  const volunteerToken = generateAccessToken({ _id: volunteerId, role: ROLES.VOLUNTEER });

  try {
    // 1. Volunteer cannot access GET /api/admin/config (403 Forbidden)
    const volRes = await fetch(`${baseUrl}/admin/config`, {
      headers: { Authorization: `Bearer ${volunteerToken}` },
    });
    assert.equal(volRes.status, 403);
    const volBody = await volRes.json();
    assert.equal(volBody.error.code, ERROR_CODES.FORBIDDEN);

    // 2. Unauthenticated request gets 401 Unauthorized
    const unauthRes = await fetch(`${baseUrl}/admin/config`);
    assert.equal(unauthRes.status, 401);

    // 3. Super Admin gets 200 with default config
    const getRes = await fetch(`${baseUrl}/admin/config`, {
      headers: { Authorization: `Bearer ${superadminToken}` },
    });
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.equal(getBody.success, true);
    assert.ok(getBody.data.matchingThresholdHigh >= 50);
    assert.ok(getBody.data.matchingThresholdLow >= 30);

    // 4. Super Admin updates tunables via PATCH /api/admin/config
    const patchRes = await fetch(`${baseUrl}/admin/config`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${superadminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        matchingThresholdHigh: 85,
        matchingThresholdLow: 65,
        escalationTimeoutMinutes: 45,
        retentionDaysClosedCases: 40,
      }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.data.matchingThresholdHigh, 85);
    assert.equal(patchBody.data.matchingThresholdLow, 65);
    assert.equal(patchBody.data.escalationTimeoutMinutes, 45);
    assert.equal(patchBody.data.retentionDaysClosedCases, 40);

    // 5. Verify AuditLog entry was recorded
    const auditRecord = await AuditLog.findOne({
      entityType: AUDIT_ENTITY_TYPE.CONFIG,
      action: 'UPDATE_SYSTEM_CONFIG',
      actorId: superadminId,
    }).sort({ timestamp: -1 });

    assert.ok(auditRecord, 'AuditLog entry must exist for config update');
    assert.equal(auditRecord.metadata.updatedFields.matchingThresholdHigh, 85);

    // 6. Cross-field validation: High threshold cannot be lower than Low threshold
    const invalidRes = await fetch(`${baseUrl}/admin/config`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${superadminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        matchingThresholdHigh: 55,
        matchingThresholdLow: 75,
      }),
    });
    assert.equal(invalidRes.status, 400, 'Must reject invalid threshold range');
    const invalidBody = await invalidRes.json();
    assert.equal(invalidBody.success, false);
  } finally {
    server.close();
    await mongoose.connection.close();
  }
});

test('Task 8.2: Audit Trail Viewer with Multi-Attribute Search & Pagination', async (t) => {
  await connectDB();
  const { server, baseUrl } = await setupTestServer();

  const adminId = new mongoose.Types.ObjectId();
  const superadminId = new mongoose.Types.ObjectId();
  const visitorId = new mongoose.Types.ObjectId();

  const adminToken = generateAccessToken({ _id: adminId, role: ROLES.ADMIN });
  const superadminToken = generateAccessToken({ _id: superadminId, role: ROLES.SUPERADMIN });
  const visitorToken = generateAccessToken({ _id: visitorId, role: ROLES.VISITOR });

  try {
    // Seed test audit log entries
    const testEntityId = new mongoose.Types.ObjectId();
    await AuditLog.deleteMany({ entityId: testEntityId });

    await AuditLog.create([
      {
        entityType: AUDIT_ENTITY_TYPE.CASE,
        entityId: testEntityId,
        action: 'TRANSITION_REPORTED_TO_SEARCHING',
        actorId: adminId,
        actorRole: ROLES.ADMIN,
        timestamp: new Date(Date.now() - 3000),
      },
      {
        entityType: AUDIT_ENTITY_TYPE.CASE,
        entityId: testEntityId,
        action: 'TRANSITION_SEARCHING_TO_MATCH_PENDING_REVIEW',
        actorId: adminId,
        actorRole: ROLES.ADMIN,
        timestamp: new Date(Date.now() - 2000),
      },
      {
        entityType: AUDIT_ENTITY_TYPE.MATCH,
        entityId: testEntityId,
        action: 'CONFIRM_MATCH',
        actorId: adminId,
        actorRole: ROLES.ADMIN,
        timestamp: new Date(Date.now() - 1000),
      },
    ]);

    // 1. Visitor cannot read audit logs (403)
    const visitorRes = await fetch(`${baseUrl}/admin/audit-logs`, {
      headers: { Authorization: `Bearer ${visitorToken}` },
    });
    assert.equal(visitorRes.status, 403);

    // 2. Admin can read audit logs with pagination
    const adminRes = await fetch(`${baseUrl}/admin/audit-logs?entityId=${testEntityId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRes.status, 200);
    const adminBody = await adminRes.json();
    assert.equal(adminBody.success, true);
    assert.equal(adminBody.pagination.total, 3);
    assert.equal(adminBody.data.length, 3);

    // 3. Filter by entityType=match
    const filterRes = await fetch(
      `${baseUrl}/admin/audit-logs?entityId=${testEntityId}&entityType=match`,
      {
        headers: { Authorization: `Bearer ${superadminToken}` },
      }
    );
    assert.equal(filterRes.status, 200);
    const filterBody = await filterRes.json();
    assert.equal(filterBody.pagination.total, 1);
    assert.equal(filterBody.data[0].action, 'CONFIRM_MATCH');

    // 4. Test page and limit
    const pageRes = await fetch(
      `${baseUrl}/admin/audit-logs?entityId=${testEntityId}&page=1&limit=2`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(pageRes.status, 200);
    const pageBody = await pageRes.json();
    assert.equal(pageBody.data.length, 2);
    assert.equal(pageBody.pagination.limit, 2);
    assert.equal(pageBody.pagination.totalPages, 2);
    assert.equal(pageBody.pagination.hasNext, true);
  } finally {
    server.close();
    await mongoose.connection.close();
  }
});

test('Task 8.3: GDPR / Privacy Anonymisation Service & Superadmin Endpoint', async (t) => {
  await connectDB();
  const { server, baseUrl } = await setupTestServer();

  const superadminId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const superadminToken = generateAccessToken({ _id: superadminId, role: ROLES.SUPERADMIN });
  const adminToken = generateAccessToken({ _id: adminId, role: ROLES.ADMIN });

  // Prepare a physical test file for photo deletion
  const testPhotoPath = path.resolve(__dirname, `test_photo_to_purge_${Date.now()}.jpg`);
  fs.writeFileSync(testPhotoPath, 'fake-jpeg-data');

  try {
    // 1. Create a Photo document
    const photoDoc = await Photo.create({
      filename: `purge-test-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 1024,
      storagePath: testPhotoPath,
      ownerId: superadminId,
      entityType: 'lost_case',
    });

    // 2. Create an ACTIVE LostPersonCase (SEARCHING)
    const activeCase = await LostPersonCase.create({
      raisedBy: superadminId,
      name: 'Ramesh Sharma',
      age: 45,
      gender: 'male',
      clothingDescription: 'Yellow shirt and white dhoti',
      contactPhone: '+919876500000',
      photoId: photoDoc._id,
      faceEmbeddings: [[0.12, 0.34, 0.56]],
      status: CASE_STATUS.SEARCHING,
    });

    // 3. Regular Admin cannot anonymize (403 Forbidden)
    const forbidRes = await fetch(`${baseUrl}/admin/cases/${activeCase._id}/anonymize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
    });
    assert.equal(forbidRes.status, 403);

    // 4. Attempt to anonymize ACTIVE case without force=true should fail (400 Bad Request)
    const activeAnonymizeRes = await fetch(
      `${baseUrl}/admin/cases/${activeCase._id}/anonymize`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${superadminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ force: false }),
      }
    );
    assert.equal(activeAnonymizeRes.status, 400);
    const activeBody = await activeAnonymizeRes.json();
    assert.ok(activeBody.error.message.includes('Only closed cases'));

    // 5. Close the case to REUNITED
    activeCase.status = CASE_STATUS.REUNITED;
    activeCase.reunitedAt = new Date();
    await activeCase.save();

    // 6. Super Admin anonymizes closed case
    const anonymizeRes = await fetch(`${baseUrl}/admin/cases/${activeCase._id}/anonymize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${superadminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: 'Nashik Mela GDPR Privacy Request' }),
    });
    assert.equal(anonymizeRes.status, 200);
    const anonymizeBody = await anonymizeRes.json();
    assert.equal(anonymizeBody.success, true);
    assert.equal(anonymizeBody.data.anonymized, true);

    // 7. Verify LostPersonCase PII is scrubbed, metrics preserved
    const refreshedCase = await LostPersonCase.findById(activeCase._id);
    assert.equal(refreshedCase.name, '[ANONYMIZED]');
    assert.equal(refreshedCase.contactPhone, null);
    assert.equal(refreshedCase.clothingDescription, null);
    assert.equal(refreshedCase.photoId, null);
    assert.deepEqual(refreshedCase.faceEmbeddings, []);
    assert.equal(refreshedCase.isAnonymized, true);
    assert.ok(refreshedCase.anonymizedAt);
    assert.equal(refreshedCase.age, 45, 'Age should be preserved for statistics');
    assert.equal(refreshedCase.gender, 'male', 'Gender should be preserved for statistics');

    // 8. Verify Photo was purged from disk and marked scrubbed
    assert.equal(fs.existsSync(testPhotoPath), false, 'Photo file must be unlinked from disk');
    const refreshedPhoto = await Photo.findById(photoDoc._id);
    assert.equal(refreshedPhoto.storagePath, 'SCRUBBED');
    assert.equal(refreshedPhoto.isAnonymized, true);

    // 9. Re-call is idempotent
    const secondCall = await fetch(`${baseUrl}/admin/cases/${activeCase._id}/anonymize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${superadminToken}`,
        'Content-Type': 'application/json',
      },
    });
    assert.equal(secondCall.status, 200);
    const secondBody = await secondCall.json();
    assert.equal(secondBody.data.alreadyAnonymized, true);
  } finally {
    if (fs.existsSync(testPhotoPath)) {
      fs.unlinkSync(testPhotoPath);
    }
    server.close();
    await mongoose.connection.close();
  }
});

test('Task 8.4: Scheduled Retention Worker Cycle', async (t) => {
  await connectDB();

  const superadminId = new mongoose.Types.ObjectId();

  // Configure retention period to 30 days
  await SystemConfig.findOneAndUpdate(
    { singletonKey: 'GLOBAL_CONFIG' },
    { retentionDaysClosedCases: 30 },
    { upsert: true, new: true }
  );

  const pastCutoff = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);
  const recentDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

  // Case A: Closed (REUNITED) and older than 30 days -> MUST be anonymized
  const caseA = await LostPersonCase.create({
    raisedBy: superadminId,
    name: 'Old Reunited Case A',
    contactPhone: '9876543211',
    status: CASE_STATUS.REUNITED,
  });
  // Force updatedAt to past
  await LostPersonCase.updateOne({ _id: caseA._id }, { $set: { updatedAt: pastCutoff } }, { timestamps: false });

  // Case B: Closed (CANCELLED) and older than 30 days -> MUST be anonymized
  const caseB = await LostPersonCase.create({
    raisedBy: superadminId,
    name: 'Old Cancelled Case B',
    contactPhone: '9876543212',
    status: CASE_STATUS.CANCELLED,
  });
  await LostPersonCase.updateOne({ _id: caseB._id }, { $set: { updatedAt: pastCutoff } }, { timestamps: false });

  // Case C: Active (SEARCHING) and older than 30 days -> MUST NOT be anonymized
  const caseC = await LostPersonCase.create({
    raisedBy: superadminId,
    name: 'Active Old Case C',
    contactPhone: '9876543213',
    status: CASE_STATUS.SEARCHING,
  });
  await LostPersonCase.updateOne({ _id: caseC._id }, { $set: { updatedAt: pastCutoff } }, { timestamps: false });

  // Case D: Closed (REUNITED) but recent (5 days old) -> MUST NOT be anonymized
  const caseD = await LostPersonCase.create({
    raisedBy: superadminId,
    name: 'Recent Reunited Case D',
    contactPhone: '9876543214',
    status: CASE_STATUS.REUNITED,
  });
  await LostPersonCase.updateOne({ _id: caseD._id }, { $set: { updatedAt: recentDate } }, { timestamps: false });

  try {
    // Run retention cycle
    const result = await runRetentionCycle({ id: superadminId, role: 'superadmin' });
    assert.ok(result.processedCount >= 2, 'Must have processed at least Case A and Case B');

    // Verify Case A and Case B are anonymized
    const checkA = await LostPersonCase.findById(caseA._id);
    const checkB = await LostPersonCase.findById(caseB._id);
    assert.equal(checkA.isAnonymized, true);
    assert.equal(checkA.name, '[ANONYMIZED]');
    assert.equal(checkB.isAnonymized, true);
    assert.equal(checkB.name, '[ANONYMIZED]');

    // Verify Case C and Case D are untouched
    const checkC = await LostPersonCase.findById(caseC._id);
    const checkD = await LostPersonCase.findById(caseD._id);
    assert.equal(checkC.isAnonymized, false);
    assert.equal(checkC.name, 'Active Old Case C');
    assert.equal(checkD.isAnonymized, false);
    assert.equal(checkD.name, 'Recent Reunited Case D');
  } finally {
    await LostPersonCase.deleteMany({
      _id: { $in: [caseA._id, caseB._id, caseC._id, caseD._id] },
    });
    await mongoose.connection.close();
  }
});
