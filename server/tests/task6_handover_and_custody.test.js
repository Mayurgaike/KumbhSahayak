require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { connectDB } = require('../src/config/db');
const {
  LostPersonCase,
  FoundPerson,
  MatchCandidate,
  CustodyLog,
  FamilyMember,
  AuditLog,
} = require('../src/models');
const {
  CASE_STATUS,
  MATCH_STATUS,
  CUSTODY_ACTION,
  ROLES,
} = require('../src/constants/lostPersonConstants');
const { transition } = require('../src/modules/lostPerson/stateMachine/caseStateMachine');
const {
  acquireReviewerLock,
  renewReviewerHeartbeat,
  releaseReviewerLock,
  confirmMatch,
  rejectMatch,
} = require('../src/modules/lostPerson/services/matchReviewService');
const {
  generateHandoverOtp,
  verifyHandoverOtp,
} = require('../src/modules/lostPerson/services/handoverService');
const {
  recordCustodyAction,
  getCustodyHistory,
} = require('../src/modules/lostPerson/services/custodyService');
const {
  registerFoundPerson,
  transferCustody,
} = require('../src/modules/lostPerson/services/foundPersonService');
const {
  createCase,
  cancelCase,
} = require('../src/modules/lostPerson/services/caseService');

test('Task 6.1: End-to-End State Machine Flow & Transition Enforcement', async (t) => {
  await connectDB();

  const guardianId = new mongoose.Types.ObjectId();
  const volunteerId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  // 1. Create Case: starts in REPORTED, immediately moves to SEARCHING
  const caseDoc = await createCase(
    {
      name: 'Simulated Child lost at Ram Ghat',
      age: 8,
      gender: 'male',
      contactPhone: '9876543210',
    },
    { id: guardianId.toString(), role: ROLES.VISITOR }
  );

  assert.equal(caseDoc.status, CASE_STATUS.SEARCHING, 'Case must be in SEARCHING state');

  const adminActor = { id: adminId.toString(), role: ROLES.ADMIN };

  // 2. SEARCHING -> MATCH_PENDING_REVIEW
  await transition(caseDoc, CASE_STATUS.MATCH_PENDING_REVIEW, adminActor, 'Potential visual match');
  assert.equal(caseDoc.status, CASE_STATUS.MATCH_PENDING_REVIEW);

  // Illegal transition check: Cannot jump straight to REUNITED
  await assert.rejects(
    () => transition(caseDoc, CASE_STATUS.REUNITED, adminActor),
    /illegal case state transition/i
  );

  // 3. MATCH_PENDING_REVIEW -> MATCH_CONFIRMED
  await transition(caseDoc, CASE_STATUS.MATCH_CONFIRMED, adminActor, 'Human visual review confirmed');
  assert.equal(caseDoc.status, CASE_STATUS.MATCH_CONFIRMED);

  // 4. MATCH_CONFIRMED -> FAMILY_INFORMED
  await transition(caseDoc, CASE_STATUS.FAMILY_INFORMED, adminActor, 'Guardian notified via SMS and App');
  assert.equal(caseDoc.status, CASE_STATUS.FAMILY_INFORMED);

  // 5. FAMILY_INFORMED -> REUNITED (via OTP handover)
  const { plainOtp } = await generateHandoverOtp(caseDoc._id);
  assert.equal(plainOtp.length, 6);

  await verifyHandoverOtp(caseDoc._id, plainOtp, { id: volunteerId.toString(), role: ROLES.VOLUNTEER });
  const reunitedCase = await LostPersonCase.findById(caseDoc._id);
  assert.equal(reunitedCase.status, CASE_STATUS.REUNITED);
  assert.ok(reunitedCase.reunitedAt);

  // Clean up
  await LostPersonCase.findByIdAndDelete(caseDoc._id);
  await AuditLog.deleteMany({ entityId: caseDoc._id });
  await mongoose.connection.close();
});

test('Task 6.2: Reviewer Concurrency Locks & Heartbeat', async (t) => {
  await connectDB();

  const caseId = new mongoose.Types.ObjectId();
  const operator1 = new mongoose.Types.ObjectId().toString();
  const operator2 = new mongoose.Types.ObjectId().toString();

  const candidate = await MatchCandidate.create({
    caseId,
    confidenceScore: 88,
    status: MATCH_STATUS.PENDING_REVIEW,
    sourceType: 'found_person',
  });

  // Operator 1 locks candidate
  const locked = await acquireReviewerLock(candidate._id, operator1);
  assert.equal(locked.lockedBy.toString(), operator1);
  assert.ok(new Date(locked.lockedUntil) > new Date());

  // Operator 2 attempts to lock the same candidate -> Rejected with 409
  await assert.rejects(
    () => acquireReviewerLock(candidate._id, operator2),
    /locked and being reviewed/i
  );

  // Operator 1 renews heartbeat
  const renewed = await renewReviewerHeartbeat(candidate._id, operator1);
  assert.ok(new Date(renewed.lockedUntil) > new Date(locked.lockedUntil));

  // Operator 2 cannot renew Operator 1's heartbeat
  await assert.rejects(
    () => renewReviewerHeartbeat(candidate._id, operator2),
    /not owned/i
  );

  // Operator 1 releases lock
  await releaseReviewerLock(candidate._id, operator1);

  // Operator 2 can now acquire the lock
  const lockedByOp2 = await acquireReviewerLock(candidate._id, operator2);
  assert.equal(lockedByOp2.lockedBy.toString(), operator2);

  // Clean up
  await MatchCandidate.findByIdAndDelete(candidate._id);
  await mongoose.connection.close();
});

test('Task 6.3: Handover OTP Security, Expiry & Max Attempts Limit', async (t) => {
  await connectDB();

  const caseDoc = await LostPersonCase.create({
    raisedBy: new mongoose.Types.ObjectId(),
    name: 'OTP Test Child',
    status: CASE_STATUS.FAMILY_INFORMED,
  });

  const { plainOtp } = await generateHandoverOtp(caseDoc._id);

  // Verify hash in DB is bcrypt
  const inDb = await LostPersonCase.findById(caseDoc._id).select('+handoverCodeHash +handoverAttempts');
  assert.ok(inDb.handoverCodeHash.startsWith('$2'));

  const volunteerActor = { id: new mongoose.Types.ObjectId().toString(), role: ROLES.VOLUNTEER };

  // Attempt 1: Wrong code -> Fails, attempts = 1
  await assert.rejects(
    () => verifyHandoverOtp(caseDoc._id, '000000', volunteerActor),
    /invalid handover code/i
  );
  let updatedCase = await LostPersonCase.findById(caseDoc._id).select('+handoverAttempts');
  assert.equal(updatedCase.handoverAttempts, 1);

  // Attempt 2: Wrong code -> Fails, attempts = 2
  await assert.rejects(
    () => verifyHandoverOtp(caseDoc._id, '111111', volunteerActor),
    /invalid handover code/i
  );
  updatedCase = await LostPersonCase.findById(caseDoc._id).select('+handoverAttempts');
  assert.equal(updatedCase.handoverAttempts, 2);

  // Attempt 3: Wrong code -> Fails, attempts = 3
  await assert.rejects(
    () => verifyHandoverOtp(caseDoc._id, '222222', volunteerActor),
    /invalid handover code/i
  );
  updatedCase = await LostPersonCase.findById(caseDoc._id).select('+handoverAttempts');
  assert.equal(updatedCase.handoverAttempts, 3);

  // Attempt 4: Even with correct code, locked out because attempts >= 3!
  await assert.rejects(
    () => verifyHandoverOtp(caseDoc._id, plainOtp, volunteerActor),
    /maximum otp attempts exceeded/i
  );

  // Re-generate OTP resets attempts and issues new valid code
  const { plainOtp: newOtp } = await generateHandoverOtp(caseDoc._id);
  assert.notEqual(newOtp, plainOtp);

  // Now verification succeeds
  await verifyHandoverOtp(caseDoc._id, newOtp, volunteerActor);
  const closedCase = await LostPersonCase.findById(caseDoc._id);
  assert.equal(closedCase.status, CASE_STATUS.REUNITED);

  // Clean up
  await LostPersonCase.findByIdAndDelete(caseDoc._id);
  await mongoose.connection.close();
});

test('Task 6.4: CustodyLog Chain-of-Custody Tracking', async (t) => {
  await connectDB();

  const volunteer1 = { id: new mongoose.Types.ObjectId().toString(), role: ROLES.VOLUNTEER, name: 'Volunteer A' };
  const volunteer2 = { id: new mongoose.Types.ObjectId().toString(), role: ROLES.VOLUNTEER, name: 'Volunteer B' };
  const custodyZone1 = new mongoose.Types.ObjectId();
  const custodyZone2 = new mongoose.Types.ObjectId();

  // 1. Initial intake
  const foundPerson = await registerFoundPerson(
    {
      estimatedAge: 5,
      gender: 'female',
      description: 'Found alone near Tapovan bridge',
      currentCustodyPoint: custodyZone1.toString(),
      locationDescription: 'Tapovan Help Booth 1',
    },
    volunteer1
  );

  // 2. Transfer custody to another camp
  await transferCustody(
    foundPerson._id,
    {
      newCustodyLocation: 'Central Control Tent',
      newZoneId: custodyZone2.toString(),
      transferredToUserId: volunteer2.id,
      notes: 'Moved for warmth and shelter',
    },
    volunteer1
  );

  // 3. Reunion custody action
  await recordCustodyAction({
    foundPersonId: foundPerson._id,
    handlerId: volunteer2.id,
    custodyLocation: 'Central Control Tent',
    action: CUSTODY_ACTION.REUNION,
    notes: 'Handover complete to mother',
  });

  // Verify chain of custody history
  const history = await getCustodyHistory({ foundPersonId: foundPerson._id });
  assert.equal(history.length, 3);

  const actions = history.map((h) => h.action);
  assert.ok(actions.includes(CUSTODY_ACTION.INTAKE));
  assert.ok(actions.includes(CUSTODY_ACTION.TRANSFER));
  assert.ok(actions.includes(CUSTODY_ACTION.REUNION));

  // Clean up
  await FoundPerson.findByIdAndDelete(foundPerson._id);
  await CustodyLog.deleteMany({ foundPersonId: foundPerson._id });
  await mongoose.connection.close();
});

