require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { connectDB } = require('../src/config/db');
const {
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  MatchingJob,
  FamilyMember,
} = require('../src/models');
const {
  CASE_STATUS,
  MATCH_STATUS,
  JOB_STATUS,
  ERROR_CODES,
  ROLES,
} = require('../src/constants/lostPersonConstants');
const { transition } = require('../src/modules/lostPerson/stateMachine/caseStateMachine');
const { claimNextJob } = require('../src/modules/lostPerson/services/matchingJobService');
const { acquireReviewerLock } = require('../src/modules/lostPerson/services/matchReviewService');
const {
  generateHandoverOtp,
  verifyHandoverOtp,
} = require('../src/modules/lostPerson/services/handoverService');
const { createCase } = require('../src/modules/lostPerson/services/caseService');

test('Task 10.1: Concurrency Idempotency — 20 simultaneous duplicate requests result in exactly 1 case', async (t) => {
  await connectDB();

  const userId = new mongoose.Types.ObjectId();
  const idempotencyKey = `idemp-concurrency-test-${Date.now()}`;

  // Launch 20 concurrent creation attempts with identical user and idempotencyKey
  const attempts = Array.from({ length: 20 }, () =>
    createCase(
      {
        name: 'Concurrent Child',
        age: 6,
        gender: 'male',
        contactPhone: '9876543210',
        idempotencyKey,
      },
      { id: userId, _id: userId, role: ROLES.VISITOR }
    ).catch((err) => ({ error: err.message }))
  );

  const results = await Promise.all(attempts);

  // Exactly 1 case document must exist in MongoDB
  const casesInDb = await LostPersonCase.find({ raisedBy: userId, idempotencyKey });
  assert.equal(casesInDb.length, 1, 'Exactly one case must be persisted in database');

  // Verify that successful results return the same case ID
  const successResults = results.filter((r) => r && r._id);
  assert.ok(successResults.length >= 1);
  for (const res of successResults) {
    assert.equal(res._id.toString(), casesInDb[0]._id.toString());
  }

  await LostPersonCase.deleteMany({ raisedBy: userId });
  await mongoose.connection.close();
});

test('Task 10.2: Atomic Job Claiming Concurrency — 5 workers claiming 1 job at the same millisecond', async (t) => {
  await connectDB();

  await MatchingJob.deleteMany({});

  const targetId = new mongoose.Types.ObjectId();
  const singleJob = await MatchingJob.create({
    jobType: 'lost_to_found',
    targetId,
    targetType: 'case',
    status: JOB_STATUS.PENDING,
    priority: 10,
  });

  // 5 workers attempt atomic claim simultaneously
  const workerClaims = await Promise.all([
    claimNextJob('worker_alpha'),
    claimNextJob('worker_beta'),
    claimNextJob('worker_gamma'),
    claimNextJob('worker_delta'),
    claimNextJob('worker_epsilon'),
  ]);

  const claimed = workerClaims.filter((job) => job !== null);
  assert.equal(claimed.length, 1, 'Only one worker can win the atomic claim');

  // Verify winning worker lock in database
  const refreshedJob = await MatchingJob.findById(singleJob._id);
  assert.equal(refreshedJob.status, JOB_STATUS.PROCESSING);
  assert.ok(refreshedJob.workerId.startsWith('worker_'));
  assert.ok(refreshedJob.lockedUntil > new Date());

  await MatchingJob.deleteOne({ _id: singleJob._id });
  await mongoose.connection.close();
});

test('Task 10.3: Reviewer Lock Concurrency — 5 concurrent reviewers locking the same candidate', async (t) => {
  await connectDB();

  const matchCandidate = await MatchCandidate.create({
    caseId: new mongoose.Types.ObjectId(),
    foundPersonId: new mongoose.Types.ObjectId(),
    confidenceScore: 85,
    matchSource: 'camera',
    status: MATCH_STATUS.PENDING,
  });

  const reviewers = [
    { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN },
    { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN },
    { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN },
    { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN },
    { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN },
  ];

  const lockAttempts = await Promise.allSettled(
    reviewers.map((r) => acquireReviewerLock(matchCandidate._id, r))
  );

  const successfulLocks = lockAttempts.filter((res) => res.status === 'fulfilled');
  const rejectedLocks = lockAttempts.filter((res) => res.status === 'rejected');

  assert.equal(successfulLocks.length, 1, 'Only 1 reviewer can acquire the lock');
  assert.equal(rejectedLocks.length, 4, 'Other 4 reviewers must be rejected');

  await MatchCandidate.deleteOne({ _id: matchCandidate._id });
  await mongoose.connection.close();
});

test('Task 10.4: Handover OTP Lockout — 3 failed attempts lock verification even if correct OTP follows', async (t) => {
  await connectDB();

  const officer = { _id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN };
  const caseDoc = await LostPersonCase.create({
    raisedBy: officer._id,
    name: 'Lockout Test Child',
    status: CASE_STATUS.FAMILY_INFORMED,
  });

  // Generate OTP
  const { plainOtp } = await generateHandoverOtp(caseDoc._id);

  // 3 incorrect attempts
  for (let i = 1; i <= 3; i++) {
    await assert.rejects(
      () => verifyHandoverOtp(caseDoc._id, '000000', officer),
      (err) => err.code === ERROR_CODES.INVALID_OTP || err.code === ERROR_CODES.MAX_OTP_ATTEMPTS
    );
  }

  // 4th attempt with the CORRECT OTP must be rejected due to lockout
  await assert.rejects(
    () => verifyHandoverOtp(caseDoc._id, plainOtp, officer),
    (err) => {
      assert.equal(err.code, ERROR_CODES.MAX_OTP_ATTEMPTS);
      return true;
    }
  );

  // Verify case is NOT reunited
  const refreshedCase = await LostPersonCase.findById(caseDoc._id);
  assert.notEqual(refreshedCase.status, CASE_STATUS.REUNITED);

  await LostPersonCase.deleteOne({ _id: caseDoc._id });
  await mongoose.connection.close();
});

test('Task 10.5: State Machine Lifecycle — ESCALATED to MATCH_PENDING_REVIEW and Terminal Invariants', async (t) => {
  await connectDB();

  const actor = { id: new mongoose.Types.ObjectId(), role: ROLES.ADMIN };
  const caseDoc = await LostPersonCase.create({
    raisedBy: actor.id,
    name: 'Escalation Test Child',
    status: CASE_STATUS.REPORTED,
  });

  // 1. REPORTED -> SEARCHING
  await transition(caseDoc, CASE_STATUS.SEARCHING, actor);
  assert.equal(caseDoc.status, CASE_STATUS.SEARCHING);

  // 2. SEARCHING -> ESCALATED
  await transition(caseDoc, CASE_STATUS.ESCALATED, actor, 'Escalated after timeout');
  assert.equal(caseDoc.status, CASE_STATUS.ESCALATED);
  assert.ok(caseDoc.escalatedAt);

  // 3. ESCALATED -> MATCH_PENDING_REVIEW (Escalated cases keep being matched!)
  await transition(caseDoc, CASE_STATUS.MATCH_PENDING_REVIEW, actor);
  assert.equal(caseDoc.status, CASE_STATUS.MATCH_PENDING_REVIEW);

  // 4. MATCH_PENDING_REVIEW -> MATCH_CONFIRMED
  await transition(caseDoc, CASE_STATUS.MATCH_CONFIRMED, actor);
  assert.equal(caseDoc.status, CASE_STATUS.MATCH_CONFIRMED);

  // 5. MATCH_CONFIRMED -> FAMILY_INFORMED
  await transition(caseDoc, CASE_STATUS.FAMILY_INFORMED, actor);
  assert.equal(caseDoc.status, CASE_STATUS.FAMILY_INFORMED);

  // 6. FAMILY_INFORMED -> REUNITED
  await transition(caseDoc, CASE_STATUS.REUNITED, actor);
  assert.equal(caseDoc.status, CASE_STATUS.REUNITED);

  // 7. Terminal Invariant: REUNITED cannot transition anywhere
  await assert.rejects(
    () => transition(caseDoc, CASE_STATUS.SEARCHING, actor),
    (err) => err.code === ERROR_CODES.INVALID_TRANSITION
  );

  await LostPersonCase.deleteOne({ _id: caseDoc._id });
  await mongoose.connection.close();
});
