require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { connectDB } = require('../src/config/db');
const { MatchingJob, LostPersonCase, FoundPerson, FamilyMember, AuditLog } = require('../src/models');
const {
  JOB_STATUS,
  JOB_TYPE,
  CASE_STATUS,
  ROLES,
  PERMISSIONS,
} = require('../src/constants/lostPersonConstants');
const {
  enqueueJob,
  claimNextJob,
  completeJob,
  failJob,
} = require('../src/modules/lostPerson/services/matchingJobService');
const {
  FoundPersonSightingSource,
  LostReportSightingSource,
  CameraSightingSource,
  QrScanSightingSource,
} = require('../src/modules/lostPerson/sightingSources');
const { transition, isTransitionLegal } = require('../src/modules/lostPerson/stateMachine/caseStateMachine');
const { hasPermission } = require('../src/modules/lostPerson/policies/permissions');
const { generateOpaqueQRToken } = require('../src/services/qr.service');

test('Task 5.1: Durable Matching Job Atomic Claiming & Distributed Locks', async (t) => {
  await connectDB();

  // Clean test collection
  await MatchingJob.deleteMany({});

  const targetId = new mongoose.Types.ObjectId();

  // Test 1: Worker claims a PENDING job
  const job = await enqueueJob(JOB_TYPE.LOST_TO_FOUND, targetId, 10);
  assert.equal(job.status, JOB_STATUS.PENDING);
  assert.equal(job.attempts, 0);

  const claimed = await claimNextJob('test_worker_1', 30000);
  assert.ok(claimed, 'Worker 1 should claim the pending job');
  assert.equal(claimed.status, JOB_STATUS.PROCESSING);
  assert.equal(claimed.workerId, 'test_worker_1');
  assert.equal(claimed.attempts, 1);
  assert.ok(new Date(claimed.lockedUntil) > new Date(), 'lockedUntil must be in future');

  // Test 2: Another worker must NOT claim the actively locked job
  const secondWorkerClaim = await claimNextJob('test_worker_2', 30000);
  assert.equal(secondWorkerClaim, null, 'Active lock must be respected; no job claimed');

  // Test 3: Lock expires in the past -> Worker claims expired job and increments attempts
  const expiredDate = new Date(Date.now() - 5000);
  await MatchingJob.findByIdAndUpdate(job._id, {
    lockedUntil: expiredDate,
    status: JOB_STATUS.PROCESSING,
  });

  const expiredClaim = await claimNextJob('test_worker_3', 30000);
  assert.ok(expiredClaim, 'Worker 3 must claim job with expired lock');
  assert.equal(expiredClaim._id.toString(), job._id.toString());
  assert.equal(expiredClaim.attempts, 2, 'Attempts must increment on retry');
  assert.equal(expiredClaim.workerId, 'test_worker_3');

  // Test 4: Max attempts reached -> transitions to FAILED
  await MatchingJob.findByIdAndUpdate(job._id, {
    attempts: 3,
    status: JOB_STATUS.PROCESSING,
    lockedUntil: expiredDate,
  });

  const deadLetterClaim = await claimNextJob('test_worker_4', 30000);
  assert.equal(deadLetterClaim, null, 'No jobs available because max attempts reached');

  const failedJobInDb = await MatchingJob.findById(job._id);
  assert.equal(failedJobInDb.status, JOB_STATUS.FAILED);
  assert.match(failedJobInDb.error, /exceeded max/i);

  // Clean up
  await MatchingJob.deleteMany({});
  await mongoose.connection.close();
});

test('Task 5.2: Pluggable Sighting Sources Contracts', async (t) => {
  await connectDB();

  const dummyUserId = new mongoose.Types.ObjectId();
  const probeVector = new Array(128).fill(0.05);

  // 1. FoundPersonSightingSource
  const foundPerson = await FoundPerson.create({
    reportedBy: dummyUserId,
    gender: 'female',
    estimatedAge: 7,
    description: 'Found near Ghat 3',
    currentCustodyPoint: new mongoose.Types.ObjectId(),
    status: 'unmatched',
    faceEmbeddings: [probeVector],
  });

  const foundSource = new FoundPersonSightingSource();
  const foundMatchData = await foundSource.prepareMatching(foundPerson);
  assert.equal(foundMatchData.probeEmbedding.length, 128);
  assert.ok(Array.isArray(foundMatchData.candidates));

  // 2. CameraSightingSource
  const cameraSource = new CameraSightingSource();
  const cameraPayload = {
    camera_id: 'CAM_GHAT_12',
    timestamp: new Date().toISOString(),
    face_crop: '/api/photos/dummy.jpg',
    embedding: probeVector,
  };
  const cameraMatchData = await cameraSource.prepareMatching(cameraPayload);
  assert.equal(cameraMatchData.probeEmbedding.length, 128);
  assert.equal(cameraMatchData.metadata.cameraId, 'CAM_GHAT_12');

  // Rejects invalid camera embedding
  await assert.rejects(
    () => cameraSource.prepareMatching({ ...cameraPayload, embedding: [0.1, 0.2] }),
    /128-dimensional/i
  );

  // 3. QrScanSightingSource
  const opaqueToken = generateOpaqueQRToken();
  const member = await FamilyMember.create({
    registeredBy: dummyUserId,
    name: 'Lost Child QR Test',
    age: 6,
    gender: 'male',
    guardianContact: '9876543210',
    address: 'Nashik',
    opaqueToken,
    consent: { status: 'verified', given: true, timestamp: new Date() },
  });

  const qrSource = new QrScanSightingSource();
  const scanResult = await qrSource.resolveScan(opaqueToken);
  assert.ok(scanResult.member);
  assert.equal(scanResult.member._id.toString(), member._id.toString());

  // Clean up
  await FoundPerson.findByIdAndDelete(foundPerson._id);
  await FamilyMember.findByIdAndDelete(member._id);
  await mongoose.connection.close();
});

test('Task 5.3: Strict State Machine & Escalated Case Matching', async (t) => {
  await connectDB();

  const dummyUserId = new mongoose.Types.ObjectId();

  // Create a case in SEARCHING status
  const testCase = await LostPersonCase.create({
    raisedBy: dummyUserId,
    name: 'Pilgrim Test Case',
    age: 50,
    gender: 'male',
    status: CASE_STATUS.SEARCHING,
  });

  const actor = { id: dummyUserId.toString(), role: ROLES.ADMIN, ipAddress: '127.0.0.1' };

  // Legal transition: SEARCHING -> ESCALATED
  assert.ok(isTransitionLegal(CASE_STATUS.SEARCHING, CASE_STATUS.ESCALATED));
  await transition(testCase, CASE_STATUS.ESCALATED, actor, 'Escalated after 30 mins');
  assert.equal(testCase.status, CASE_STATUS.ESCALATED);

  // Legal transition: ESCALATED -> MATCH_PENDING_REVIEW (escalated cases continue to be matched!)
  assert.ok(isTransitionLegal(CASE_STATUS.ESCALATED, CASE_STATUS.MATCH_PENDING_REVIEW));
  await transition(testCase, CASE_STATUS.MATCH_PENDING_REVIEW, actor, 'Biometric match found while escalated');
  assert.equal(testCase.status, CASE_STATUS.MATCH_PENDING_REVIEW);

  // Illegal transition: MATCH_PENDING_REVIEW -> REUNITED directly is rejected
  assert.equal(isTransitionLegal(CASE_STATUS.MATCH_PENDING_REVIEW, CASE_STATUS.REUNITED), false);
  await assert.rejects(
    () => transition(testCase, CASE_STATUS.REUNITED, actor),
    /illegal case state transition/i
  );

  // Verify AuditLog record written
  const auditLogs = await AuditLog.find({ entityId: testCase._id });
  assert.ok(auditLogs.length >= 2, 'Must record audit log for each transition');

  // Clean up
  await LostPersonCase.findByIdAndDelete(testCase._id);
  await AuditLog.deleteMany({ entityId: testCase._id });
  await mongoose.connection.close();
});

test('Task 5.4: Declarative RBAC Policy Validation', (t) => {
  // Visitor permissions
  assert.equal(hasPermission(ROLES.VISITOR, PERMISSIONS.REPORT_LOST), true);
  assert.equal(hasPermission(ROLES.VISITOR, PERMISSIONS.VIEW_ALL_CASES), false);
  assert.equal(hasPermission(ROLES.VISITOR, PERMISSIONS.REVIEW_MATCH), false);

  // Volunteer permissions
  assert.equal(hasPermission(ROLES.VOLUNTEER, PERMISSIONS.REGISTER_FOUND), true);
  assert.equal(hasPermission(ROLES.VOLUNTEER, PERMISSIONS.SCAN_QR), true);
  assert.equal(hasPermission(ROLES.VOLUNTEER, PERMISSIONS.VIEW_ALL_CASES), true);
  assert.equal(hasPermission(ROLES.VOLUNTEER, PERMISSIONS.MANAGE_SYSTEM_CONFIG), false);

  // Admin permissions
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.REVIEW_MATCH), true);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.CONFIRM_MATCH), true);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.CANCEL_ANY_CASE), true);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_SYSTEM_CONFIG), false);

  // SuperAdmin has all permissions
  assert.equal(hasPermission(ROLES.SUPERADMIN, PERMISSIONS.MANAGE_SYSTEM_CONFIG), true);
  assert.equal(hasPermission(ROLES.SUPERADMIN, PERMISSIONS.ANONYMIZE_CASE), true);
});
