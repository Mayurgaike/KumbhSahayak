const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  CASE_STATUS,
  ACTIVE_CASE_STATUSES,
  CLOSED_CASE_STATUSES,
  MATCH_STATUS,
  SIGHTING_SOURCE_TYPE,
  GENDER,
  CONSENT_STATUS,
  DEFAULT_CONFIG,
} = require('../src/constants/lostPersonConstants');

const {
  SystemConfig,
  FamilyMember,
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  CustodyLog,
  AuditLog,
  MatchingJob,
  NotificationOutbox,
  Photo,
} = require('../src/models');

test('Task 1.1: Shared Constants integrity', (t) => {
  assert.equal(CASE_STATUS.REPORTED, 'REPORTED');
  assert.equal(CASE_STATUS.SEARCHING, 'SEARCHING');
  assert.equal(CASE_STATUS.MATCH_PENDING_REVIEW, 'MATCH_PENDING_REVIEW');
  assert.equal(CASE_STATUS.MATCH_CONFIRMED, 'MATCH_CONFIRMED');
  assert.equal(CASE_STATUS.FAMILY_INFORMED, 'FAMILY_INFORMED');
  assert.equal(CASE_STATUS.REUNITED, 'REUNITED');
  assert.equal(CASE_STATUS.ESCALATED, 'ESCALATED');
  assert.equal(CASE_STATUS.CANCELLED, 'CANCELLED');

  assert.equal(ACTIVE_CASE_STATUSES.length, 6);
  assert.ok(ACTIVE_CASE_STATUSES.includes('ESCALATED'));
  assert.equal(CLOSED_CASE_STATUSES.length, 2);
  assert.ok(CLOSED_CASE_STATUSES.includes('REUNITED'));
  assert.ok(CLOSED_CASE_STATUSES.includes('CANCELLED'));

  assert.equal(CONSENT_STATUS.LEGACY_UNVERIFIED, 'legacy_unverified');
  assert.equal(CONSENT_STATUS.VERIFIED, 'verified');
});

test('Task 1.2: SystemConfig Schema Validation', async (t) => {
  const config = new SystemConfig();
  assert.equal(config.singletonKey, 'GLOBAL_CONFIG');
  assert.equal(config.matchingThresholdHigh, DEFAULT_CONFIG.MATCHING_THRESHOLD_HIGH);
  assert.equal(config.matchingThresholdLow, DEFAULT_CONFIG.MATCHING_THRESHOLD_LOW);
  assert.equal(config.escalationTimeoutMinutes, DEFAULT_CONFIG.ESCALATION_TIMEOUT_MINUTES);
  assert.equal(config.reviewerLockTimeoutSeconds, DEFAULT_CONFIG.REVIEWER_LOCK_TIMEOUT_SECONDS);
  assert.equal(config.jobLockTimeoutSeconds, DEFAULT_CONFIG.JOB_LOCK_TIMEOUT_SECONDS);

  // Validate bounds
  const invalidConfig = new SystemConfig({ matchingThresholdHigh: 150 });
  const err = invalidConfig.validateSync();
  assert.ok(err.errors.matchingThresholdHigh, 'Should reject threshold > 100');
});

test('Task 1.3: FamilyMember Schema Validation & Consent Defaults', (t) => {
  const member = new FamilyMember({
    registeredBy: new mongoose.Types.ObjectId(),
    name: 'Aarav Sharma',
    age: 8,
    gender: GENDER.MALE,
    guardianContact: '+919876543210',
    address: 'Nashik',
  });

  const err = member.validateSync();
  assert.equal(err, undefined, 'Valid member should pass validation');
  assert.equal(member.consent.status, CONSENT_STATUS.LEGACY_UNVERIFIED);
  assert.equal(member.consent.given, false);
  assert.equal(member.gender, 'male');
  assert.equal(member.physicalBandIssued, false);

  // Test invalid gender
  const invalidMember = new FamilyMember({
    registeredBy: new mongoose.Types.ObjectId(),
    name: 'Test',
    age: 5,
    gender: 'invalid_gender',
    guardianContact: '+919876543210',
    address: 'Nashik',
  });
  const genderErr = invalidMember.validateSync();
  assert.ok(genderErr.errors.gender, 'Should reject invalid gender');
});

test('Task 1.4: LostPersonCase Schema & Indexes Validation', (t) => {
  const dummyCase = new LostPersonCase({
    raisedBy: new mongoose.Types.ObjectId(),
    name: 'Lost Child',
    age: 6,
    gender: GENDER.FEMALE,
    clothingDescription: 'Yellow kurta and white pyjama',
    contactPhone: '+919876543210',
    idempotencyKey: 'idemp_key_123',
  });

  assert.equal(dummyCase.status, CASE_STATUS.REPORTED);
  assert.equal(dummyCase.version, 0);
  const err = dummyCase.validateSync();
  assert.equal(err, undefined, 'Direct report without pre-registration should be valid');

  // Validate status enum
  dummyCase.status = 'INVALID_STATUS';
  const statusErr = dummyCase.validateSync();
  assert.ok(statusErr.errors.status, 'Should reject invalid case status');

  // Verify indexes on schema
  const indexes = LostPersonCase.schema.indexes();
  const partialCaseIndex = indexes.find(idx => idx[0].familyMemberId === 1 && idx[1].partialFilterExpression);
  assert.ok(partialCaseIndex, 'Partial unique index for active familyMember case must exist');
  assert.deepEqual(partialCaseIndex[1].partialFilterExpression.status.$in, ACTIVE_CASE_STATUSES);

  const idempotencyIndex = indexes.find(idx => idx[0].raisedBy === 1 && idx[0].idempotencyKey === 1);
  assert.ok(idempotencyIndex, 'Unique compound index for (raisedBy, idempotencyKey) must exist');
  assert.equal(idempotencyIndex[1].unique, true);
});

test('Task 1.5: FoundPerson Schema Validation', (t) => {
  const found = new FoundPerson({
    reportedBy: new mongoose.Types.ObjectId(),
    description: 'Wearing red shirt, holding a wooden toy',
    gender: GENDER.MALE,
    currentCustodyPoint: new mongoose.Types.ObjectId(),
  });

  assert.equal(found.status, 'unmatched');
  const err = found.validateSync();
  assert.equal(err, undefined, 'Valid found person should pass validation');

  // Missing description
  const missingDesc = new FoundPerson({
    reportedBy: new mongoose.Types.ObjectId(),
    currentCustodyPoint: new mongoose.Types.ObjectId(),
  });
  const descErr = missingDesc.validateSync();
  assert.ok(descErr.errors.description, 'Description must be required');
});

test('Task 1.6: MatchCandidate Schema & Compound Index', (t) => {
  const match = new MatchCandidate({
    caseId: new mongoose.Types.ObjectId(),
    foundPersonId: new mongoose.Types.ObjectId(),
    sourceType: SIGHTING_SOURCE_TYPE.FOUND_PERSON,
    confidenceScore: 92.5,
  });

  assert.equal(match.status, MATCH_STATUS.PENDING_REVIEW);
  assert.equal(match.isWeakCandidate, false);
  const err = match.validateSync();
  assert.equal(err, undefined);

  // Verify compound unique index
  const indexes = MatchCandidate.schema.indexes();
  const compoundMatchIndex = indexes.find(idx => idx[0].caseId === 1 && idx[0].foundPersonId === 1);
  assert.ok(compoundMatchIndex, 'Compound unique index for (caseId, foundPersonId) must exist');
  assert.equal(compoundMatchIndex[1].unique, true);
});

test('Task 1.7: CustodyLog & AuditLog Schemas Validation', (t) => {
  const custody = new CustodyLog({
    handlerId: new mongoose.Types.ObjectId(),
    custodyLocation: 'Sector 4 Medical Camp Help Desk',
    action: 'intake',
  });
  assert.equal(custody.validateSync(), undefined);

  const audit = new AuditLog({
    entityType: 'case',
    entityId: new mongoose.Types.ObjectId(),
    action: 'STATUS_TRANSITION',
    fromState: 'SEARCHING',
    toState: 'MATCH_PENDING_REVIEW',
    actorId: new mongoose.Types.ObjectId(),
    actorRole: 'admin',
    reason: 'High confidence biometric candidate detected',
  });
  assert.equal(audit.validateSync(), undefined);
});

test('Task 1.8: MatchingJob & NotificationOutbox Schemas Validation', (t) => {
  const job = new MatchingJob({
    jobType: 'lost_to_found',
    targetId: new mongoose.Types.ObjectId(),
    targetType: 'case',
  });
  assert.equal(job.status, 'PENDING');
  assert.equal(job.attempts, 0);
  assert.equal(job.maxAttempts, 3);
  assert.equal(job.validateSync(), undefined);

  const outbox = new NotificationOutbox({
    recipientPhone: '+919876543210',
    channel: 'sms',
    templateId: 'MATCH_CONFIRMED_ALERT',
    payload: { caseName: 'Aarav' },
    idempotencyKey: 'outbox_key_001',
  });
  assert.equal(outbox.status, 'pending');
  assert.equal(outbox.validateSync(), undefined);
});

test('Task 1.9: Photo Schema Validation', (t) => {
  const photo = new Photo({
    filename: 'test-uuid-photo.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 1024 * 500,
    storagePath: '/uploads/test-uuid-photo.jpg',
    ownerId: new mongoose.Types.ObjectId(),
    entityType: 'family_member',
  });
  assert.equal(photo.validateSync(), undefined);

  const oversizedPhoto = new Photo({
    filename: 'oversized.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 10 * 1024 * 1024, // 10MB
    storagePath: '/uploads/oversized.jpg',
    ownerId: new mongoose.Types.ObjectId(),
    entityType: 'family_member',
  });
  const sizeErr = oversizedPhoto.validateSync();
  assert.ok(sizeErr.errors.sizeBytes, 'Should reject photo > 5MB');
});

