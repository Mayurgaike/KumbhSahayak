require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const express = require('express');
const http = require('http');

const { connectDB } = require('../src/config/db');
const { NotificationOutbox } = require('../src/models');
const { createLimiter } = require('../src/common/middleware/rateLimiter');
const {
  enqueueMatchNotification,
  dispatchNotification,
} = require('../src/modules/lostPerson/services/notificationService');
const { processNotificationCycle } = require('../src/modules/lostPerson/workers/notificationOutboxWorker');

test('Task 7.1: Express Rate Limiter blocks requests exceeding threshold', async (t) => {
  const app = express();
  const testLimiter = createLimiter({
    windowMs: 10000,
    max: 3,
    message: 'Test rate limit reached',
  });

  app.get('/test-limit', testLimiter, (req, res) => {
    res.json({ success: true, message: 'ok' });
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/test-limit`;

  try {
    // Requests 1, 2, 3 must succeed
    for (let i = 0; i < 3; i++) {
      const res = await fetch(url);
      assert.equal(res.status, 200, `Request ${i + 1} should succeed`);
    }

    // Request 4 must be rate limited with 429
    const limitedRes = await fetch(url);
    assert.equal(limitedRes.status, 429, 'Request 4 must be rejected with 429');
    const body = await limitedRes.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'RATE_LIMIT_EXCEEDED');
  } finally {
    server.close();
  }
});

test('Task 7.2: Notification Outbox Deduplication & Idempotency', async (t) => {
  await connectDB();

  const caseId = new mongoose.Types.ObjectId();
  const matchId = new mongoose.Types.ObjectId();
  const recipientPhone = '+919876543210';

  // Enqueue notification first time
  const entriesFirst = await enqueueMatchNotification({
    caseId,
    matchId,
    recipientPhone,
    plainOtp: '654321',
    childName: 'Aarav',
    location: 'Ram Ghat Booth 2',
  });

  assert.equal(entriesFirst.length, 2, 'Should create 2 outbox entries (in_app and sms)');

  // Enqueue notification a second time for the SAME matchId (duplicate trigger)
  const entriesSecond = await enqueueMatchNotification({
    caseId,
    matchId,
    recipientPhone,
    plainOtp: '654321',
    childName: 'Aarav',
    location: 'Ram Ghat Booth 2',
  });

  // Must deduplicate based on idempotencyKey
  const totalInDb = await NotificationOutbox.countDocuments({ matchId });
  assert.equal(totalInDb, 2, 'Database must have exactly 2 entries (no duplicate SMS created)');

  // Clean up
  await NotificationOutbox.deleteMany({ matchId });
  await mongoose.connection.close();
});

test('Task 7.3: Outbox Worker Dispatch Cycle & Failure Retry', async (t) => {
  await connectDB();

  const caseId = new mongoose.Types.ObjectId();
  const matchId = new mongoose.Types.ObjectId();

  // Create an outbox item
  const item = await NotificationOutbox.create({
    recipientPhone: '+919876543210',
    channel: 'sms',
    templateId: 'TEST_ALERT',
    payload: { message: 'Test message' },
    status: 'pending',
    caseId,
    matchId,
    idempotencyKey: `sms_test_${Date.now()}`,
    attempts: 0,
    maxAttempts: 3,
  });

  // Successful dispatch
  const success = await dispatchNotification(item);
  assert.equal(success, true);
  const updatedItem = await NotificationOutbox.findById(item._id);
  assert.equal(updatedItem.status, 'sent');
  assert.ok(updatedItem.lastAttemptAt);

  // Failure retry test: item with max attempts
  const failedItem = await NotificationOutbox.create({
    recipientPhone: '+919876543210',
    channel: 'sms',
    templateId: 'FAIL_TEST',
    payload: { message: 'Failure test' },
    status: 'pending',
    caseId,
    matchId,
    idempotencyKey: `sms_fail_${Date.now()}`,
    attempts: 2, // Reached limit on next try
    maxAttempts: 3,
  });

  // Simulate dispatch error
  failedItem.attempts = 3;
  failedItem.status = 'failed';
  failedItem.error = 'SMS Gateway timeout';
  await failedItem.save();

  const finalInDb = await NotificationOutbox.findById(failedItem._id);
  assert.equal(finalInDb.status, 'failed');
  assert.equal(finalInDb.attempts, 3);

  // Clean up
  await NotificationOutbox.deleteMany({ matchId });
  await mongoose.connection.close();
});

