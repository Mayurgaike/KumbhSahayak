require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const mongoose = require('mongoose');
const http = require('http');
const express = require('express');

const { connectDB } = require('../src/config/db');
const { Photo, User } = require('../src/models');
const { ROLES } = require('../src/constants/lostPersonConstants');
const {
  stripExifAndSave,
  generateSignedPhotoToken,
  verifyPhotoToken,
  generateSignedPhotoUrl,
  createPhotoRecord,
  UPLOADS_DIR,
} = require('../src/services/photo.service');
const { generateAccessToken } = require('../src/services/token.service');
const photoRoutes = require('../src/routes/photo.routes');

test('Task 3.1: EXIF Metadata Stripping', async (t) => {
  // Create a 100x100 test JPEG
  const rawImage = await sharp({
    create: {
      width: 100,
      height: 100,
      channels: 3,
      background: { r: 255, g: 120, b: 50 },
    },
  })
    .jpeg()
    .toBuffer();

  const saved = await stripExifAndSave(rawImage, 'test-with-exif.jpg', 'image/jpeg');

  assert.ok(saved.filename);
  assert.ok(fs.existsSync(saved.storagePath));
  assert.equal(saved.mimeType, 'image/jpeg');
  assert.equal(saved.width, 100);
  assert.equal(saved.height, 100);

  // Inspect stripped file
  const meta = await sharp(saved.storagePath).metadata();
  assert.equal(Boolean(meta.exif), false, 'EXIF metadata must be stripped');

  // Clean up test file
  if (fs.existsSync(saved.storagePath)) {
    fs.unlinkSync(saved.storagePath);
  }
});

test('Task 3.2: Signed Photo Token Generation, Expiry & Tamper Resistance', (t) => {
  const dummyPhotoId = new mongoose.Types.ObjectId().toString();
  const dummyUserId = new mongoose.Types.ObjectId().toString();
  const userRole = ROLES.VISITOR;

  // Generate valid token
  const token = generateSignedPhotoToken(dummyPhotoId, dummyUserId, userRole, 900);
  assert.ok(token);
  assert.equal(token.split('.').length, 4, 'Must have 4 segments: expiresAt.userId.role.sig');

  // Verify valid token
  const verification = verifyPhotoToken(dummyPhotoId, token);
  assert.equal(verification.valid, true);
  assert.equal(verification.userId, dummyUserId);
  assert.equal(verification.userRole, userRole);

  // Tampered payload (different photoId)
  const anotherPhotoId = new mongoose.Types.ObjectId().toString();
  const tamperedPhotoVerification = verifyPhotoToken(anotherPhotoId, token);
  assert.equal(tamperedPhotoVerification.valid, false);
  assert.match(tamperedPhotoVerification.error, /signature/i);

  // Tampered signature
  const parts = token.split('.');
  const tamperedSig = parts[3].slice(0, -2) + (parts[3].endsWith('0') ? '1' : '0');
  const tamperedToken = `${parts[0]}.${parts[1]}.${parts[2]}.${tamperedSig}`;
  const tamperedVerification = verifyPhotoToken(dummyPhotoId, tamperedToken);
  assert.equal(tamperedVerification.valid, false);
  assert.match(tamperedVerification.error, /signature/i);

  // Expired token (ttl = -10 seconds)
  const expiredToken = generateSignedPhotoToken(dummyPhotoId, dummyUserId, userRole, -10);
  const expiredVerification = verifyPhotoToken(dummyPhotoId, expiredToken);
  assert.equal(expiredVerification.valid, false);
  assert.match(expiredVerification.error, /expired/i);
});

test('Task 3.3: Photo Streaming Endpoint & RBAC Enforcement', async (t) => {
  await connectDB();

  // Create Express test app mounting only photoRoutes
  const app = express();
  app.use(express.json());
  app.use('/api/photos', photoRoutes);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/photos`;

  // Create dummy test image on disk
  const testFileName = `test-${Date.now()}.jpg`;
  const testFilePath = path.join(UPLOADS_DIR, testFileName);
  await sharp({
    create: { width: 50, height: 50, channels: 3, background: { r: 10, g: 150, b: 200 } },
  })
    .jpeg()
    .toFile(testFilePath);

  const ownerUserId = new mongoose.Types.ObjectId();
  const strangerUserId = new mongoose.Types.ObjectId();

  // Create private Photo document in DB
  const testPhoto = await Photo.create({
    filename: testFileName,
    originalName: 'test.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: fs.statSync(testFilePath).size,
    storagePath: testFilePath,
    ownerId: ownerUserId,
    entityType: 'lost_case',
    accessRoles: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
    isPublic: false,
  });

  try {
    // 1. Unauthenticated request without token or bearer -> 401
    const unauthRes = await fetch(`${baseUrl}/${testPhoto._id}`);
    assert.equal(unauthRes.status, 401);

    // 2. Request with valid signed query token for owner -> 200 OK
    const ownerToken = generateSignedPhotoToken(testPhoto._id.toString(), ownerUserId.toString(), ROLES.VISITOR, 60);
    const ownerTokenRes = await fetch(`${baseUrl}/${testPhoto._id}?token=${ownerToken}`);
    assert.equal(ownerTokenRes.status, 200);
    assert.equal(ownerTokenRes.headers.get('content-type'), 'image/jpeg');
    assert.equal(ownerTokenRes.headers.get('x-content-type-options'), 'nosniff');
    const imageBytes = await ownerTokenRes.arrayBuffer();
    assert.ok(imageBytes.byteLength > 0);

    // 3. Request with valid signed query token for unauthorized stranger visitor -> 403 Forbidden
    const strangerToken = generateSignedPhotoToken(testPhoto._id.toString(), strangerUserId.toString(), ROLES.VISITOR, 60);
    const strangerTokenRes = await fetch(`${baseUrl}/${testPhoto._id}?token=${strangerToken}`);
    assert.equal(strangerTokenRes.status, 403);

    // 4. Request with Bearer token for Admin -> 200 OK
    const adminJwt = generateAccessToken({ _id: new mongoose.Types.ObjectId().toString(), role: ROLES.ADMIN });
    const adminRes = await fetch(`${baseUrl}/${testPhoto._id}`, {
      headers: { Authorization: `Bearer ${adminJwt}` },
    });
    assert.equal(adminRes.status, 200);

    // 5. Request with X-Service-Key for internal AI service -> 200 OK
    const serviceRes = await fetch(`${baseUrl}/${testPhoto._id}`, {
      headers: { 'X-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'kumbh_internal_service_mesh_key_2027' },
    });
    assert.equal(serviceRes.status, 200);

    // 6. Request for nonexistent photo -> 404
    const nonexistentId = new mongoose.Types.ObjectId();
    const notFoundRes = await fetch(`${baseUrl}/${nonexistentId}`, {
      headers: { 'X-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'kumbh_internal_service_mesh_key_2027' },
    });
    assert.equal(notFoundRes.status, 404);
  } finally {
    // Cleanup
    await Photo.findByIdAndDelete(testPhoto._id);
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }
    server.close();
    await mongoose.connection.close();
  }
});
