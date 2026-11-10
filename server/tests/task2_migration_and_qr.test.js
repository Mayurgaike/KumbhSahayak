require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const {
  generateOpaqueQRToken,
  verifyOpaqueQRToken,
  generateDigitalQR,
} = require('../src/services/qr.service');

const { generateAccessToken } = require('../src/services/token.service');
const authenticate = require('../src/middleware/authenticate');
const { up, down } = require('../src/scripts/migrations/001_lost_person_hardening');
const { connectDB } = require('../src/config/db');
const { FamilyMember, LostPersonCase } = require('../src/models');
const { CASE_STATUS, CONSENT_STATUS } = require('../src/constants/lostPersonConstants');

test('Task 2.1: Opaque QR Token Generation & Tamper Resistance', (t) => {
  const token = generateOpaqueQRToken();
  assert.ok(typeof token === 'string');
  assert.ok(token.includes('.'), 'Must be in format rawUuid.signature');

  // Verify valid token
  const rawId = verifyOpaqueQRToken(token);
  assert.ok(rawId, 'Should extract raw UUID');
  assert.equal(typeof rawId, 'string');

  // Tampered token test (modify signature)
  const [uuid, sig] = token.split('.');
  const tamperedSig = sig.slice(0, -2) + (sig.endsWith('a') ? 'b' : 'a');
  const tamperedToken = `${uuid}.${tamperedSig}`;
  assert.throws(() => verifyOpaqueQRToken(tamperedToken), /signature/i);

  // Tampered payload test
  const tamperedId = '00000000-0000-0000-0000-000000000000';
  assert.throws(() => verifyOpaqueQRToken(`${tamperedId}.${sig}`), /signature/i);

  // Malformed token test
  assert.throws(() => verifyOpaqueQRToken('invalid-token-no-dot'), /Invalid token structure/i);
});

test('Task 2.2: Authenticate Middleware rejects family_qr token confusion', (t) => {
  // Generate a family_qr token
  const familyQrToken = generateDigitalQR('dummy_family_id');

  // Mock Express req, res, next
  const req = {
    headers: {
      authorization: `Bearer ${familyQrToken}`,
    },
  };
  let statusCode = null;
  let responseBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseBody = data;
      return this;
    },
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };

  authenticate(req, res, next);

  assert.equal(nextCalled, false, 'next() must NOT be called for family_qr token');
  assert.equal(statusCode, 401);
  assert.ok(responseBody.error);
  assert.equal(responseBody.error.code, 'INVALID_TOKEN');

  // Also verify token with no role is rejected
  const tokenNoRole = jwt.sign({ id: 'dummy_user_id' }, process.env.JWT_SECRET || 'your_jwt_secret_here');
  const req2 = { headers: { authorization: `Bearer ${tokenNoRole}` } };
  let status2 = null;
  const res2 = {
    status(code) { status2 = code; return this; },
    json() { return this; },
  };
  let next2 = false;
  authenticate(req2, res2, () => { next2 = true; });
  assert.equal(next2, false);
  assert.equal(status2, 401);

  // Verify legitimate user access token is accepted
  const legitimateToken = generateAccessToken({ _id: 'user_123', role: 'volunteer', zoneId: 'zone_456' });
  const req3 = { headers: { authorization: `Bearer ${legitimateToken}` } };
  let next3 = false;
  authenticate(req3, res, () => { next3 = true; });
  assert.equal(next3, true);
  assert.equal(req3.user.id, 'user_123');
  assert.equal(req3.user.role, 'volunteer');
});

test('Task 2.3: Reversible Migration 001 UP and DOWN', async (t) => {
  await connectDB();
  const db = mongoose.connection.db;

  // Run DOWN (rollback)
  await down(db);

  // Check state after rollback
  const rolledBackCases = await db.collection('lostpersoncases').find({}).toArray();
  for (const c of rolledBackCases) {
    assert.ok(['open', 'found', 'expired'].includes(c.status), `Rolled back status should be legacy: ${c.status}`);
  }

  // Run UP (upgrade)
  await up(db);

  // Check state after upgrade
  const upgradedCases = await db.collection('lostpersoncases').find({}).toArray();
  for (const c of upgradedCases) {
    assert.ok(
      [CASE_STATUS.SEARCHING, CASE_STATUS.REUNITED, CASE_STATUS.ESCALATED].includes(c.status),
      `Upgraded status should be hardened: ${c.status}`
    );
  }

  const upgradedMembers = await db.collection('familymembers').find({}).toArray();
  for (const m of upgradedMembers) {
    assert.equal(m.consent.status, CONSENT_STATUS.LEGACY_UNVERIFIED);
    assert.equal(m.consent.given, false);
    assert.ok(m.opaqueToken, 'Opaque token must be present');
    assert.equal(m.physicalBandIssued, false, 'Band issued must be reset until re-consent');
    if (m.passphrase) {
      assert.ok(m.passphrase.startsWith('$2'), 'Passphrase must be bcrypt hashed');
    }
  }

  await mongoose.connection.close();
});
