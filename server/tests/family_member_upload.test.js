const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');
const express = require('express');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { connectDB } = require('../src/config/db');
const { User, FamilyMember, Photo } = require('../src/models');
const familyRoutes = require('../src/routes/family.routes');
const errorHandler = require('../src/middleware/errorHandler');

test('Family Member Registration with & without Photo Upload', async (t) => {
  await connectDB();

  // Create test visitor user
  const visitor = await User.findOneAndUpdate(
    { phone: '+919999900001' },
    {
      $set: {
        name: 'Test Visitor Yogita',
        phone: '+919999900001',
        role: 'visitor',
        passwordHash: 'dummy',
      },
    },
    { upsert: true, new: true }
  );

  const token = jwt.sign(
    { id: visitor._id.toString(), role: visitor.role, name: visitor.name },
    process.env.JWT_SECRET || 'your_jwt_secret_here',
    { expiresIn: '1h' }
  );

  // Set up Express app with familyRoutes
  const app = express();
  app.use(express.json());
  app.use('/api/family-members', familyRoutes);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/family-members`;

  // Create a dummy image buffer for upload test
  const testImgBuffer = await sharp({
    create: {
      width: 100,
      height: 100,
      channels: 3,
      background: { r: 255, g: 100, b: 50 },
    },
  }).jpeg().toBuffer();

  await t.test('POST /api/family-members succeeds with photo upload', async () => {
    const boundary = '----WebKitFormBoundaryTest123456';
    const parts = [
      `--${boundary}\r\nContent-Disposition: form-data; name="name"\r\n\r\nSachin madhukar patil\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="age"\r\n\r\n23\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="guardianContact"\r\n\r\n9766766093\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="address"\r\n\r\nNashik City\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="passphrase"\r\n\r\nHe is my husband\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="consentGiven"\r\n\r\ntrue\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="shrutiii.jpeg"\r\nContent-Type: image/jpeg\r\n\r\n`,
    ];

    const bodyBuffer = Buffer.concat([
      Buffer.from(parts.join('')),
      testImgBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: bodyBuffer,
    });

    const data = await res.json();
    assert.equal(res.status, 201, `Expected 201 Created but got ${res.status}: ${JSON.stringify(data)}`);
    assert.ok(data.familyMember, 'familyMember object should be returned');
    assert.equal(data.familyMember.name, 'Sachin madhukar patil');
    assert.equal(data.familyMember.age, 23);
    assert.ok(data.familyMember.digitalQR, 'Digital QR should be generated');
    assert.ok(data.familyMember.opaqueToken, 'Opaque token should be generated');
    assert.ok(data.familyMember.photoId, 'photoId should be created');
    assert.ok(data.familyMember.photoUrl, 'photoUrl should be populated');

    // Verify photo record in DB
    const photoDoc = await Photo.findById(data.familyMember.photoId);
    assert.ok(photoDoc, 'Photo document must exist in MongoDB');
    assert.ok(fs.existsSync(photoDoc.storagePath), 'Sanitized photo file must exist on disk');

    // Clean up photo file and document
    try { 
      if (fs.existsSync(photoDoc.storagePath)) {
        fs.unlinkSync(photoDoc.storagePath); 
      }
      await Photo.deleteOne({ _id: photoDoc._id });
    } catch (_) {}
  });

  await t.test('POST /api/family-members succeeds without photo', async () => {
    const boundary = '----WebKitFormBoundaryTestNoPhoto';
    const parts = [
      `--${boundary}\r\nContent-Disposition: form-data; name="name"\r\n\r\nAarav Patil\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="age"\r\n\r\n8\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="guardianContact"\r\n\r\n9766766093\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="address"\r\n\r\nNashik City\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="passphrase"\r\n\r\nMy Little Star\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="consentGiven"\r\n\r\ntrue\r\n`,
      `--${boundary}--\r\n`,
    ];

    const bodyBuffer = Buffer.from(parts.join(''));

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: bodyBuffer,
    });

    const data = await res.json();
    assert.equal(res.status, 201, `Expected 201 Created but got ${res.status}: ${JSON.stringify(data)}`);
    assert.ok(data.familyMember);
    assert.equal(data.familyMember.name, 'Aarav Patil');
    assert.equal(data.familyMember.photoId, null);
  });

  // Clean up
  await FamilyMember.deleteMany({ guardianContact: '9766766093' });
  await User.deleteMany({ phone: '+919999900001' });
  await new Promise((resolve) => server.close(resolve));
  await require('mongoose').disconnect();
});
