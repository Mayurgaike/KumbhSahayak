const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const { Photo } = require('../models');
const { ROLES } = require('../constants/lostPersonConstants');
const logger = require('../config/logger');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getPhotoSigningSecret() {
  const secret = process.env.PHOTO_SIGNING_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('PHOTO_SIGNING_SECRET is not configured in production environment');
    }
    return 'kumbh_photo_secure_signing_secret_2027';
  }
  return secret;
}

/**
 * Strips all EXIF metadata and GPS tags from an image buffer and saves to disk.
 *
 * @param {Buffer} buffer - Image file buffer
 * @param {string} originalName - Original filename
 * @param {string} mimeType - image/jpeg, image/png, image/webp
 * @returns {Promise<{ filename: string, storagePath: string, mimeType: string, sizeBytes: number, width: number, height: number }>}
 */
async function stripExifAndSave(buffer, originalName, mimeType) {
  const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpeg';
  const filename = `${uuidv4()}${ext}`;
  const storagePath = path.join(UPLOADS_DIR, filename);

  // Sharp automatically discards EXIF/IPTC/XMP metadata unless .withMetadata() is explicitly invoked.
  // .rotate() will automatically rotate using the EXIF orientation tag before EXIF is discarded.
  let transform = sharp(buffer).rotate();

  if (mimeType === 'image/jpeg') {
    transform = transform.jpeg({ quality: 85, mozjpeg: true });
  } else if (mimeType === 'image/png') {
    transform = transform.png({ compressionLevel: 8 });
  } else if (mimeType === 'image/webp') {
    transform = transform.webp({ quality: 85 });
  }

  const { data, info } = await transform.toBuffer({ resolveWithObject: true });
  await fs.promises.writeFile(storagePath, data);

  logger.info('Image EXIF stripped and saved securely', {
    filename,
    originalSize: buffer.length,
    sanitizedSize: info.size,
    dimensions: `${info.width}x${info.height}`,
  });

  return {
    filename,
    storagePath,
    mimeType: mimeType === 'image/jpeg' ? 'image/jpeg' : mimeType === 'image/png' ? 'image/png' : 'image/webp',
    sizeBytes: info.size,
    width: info.width,
    height: info.height,
  };
}

/**
 * Generates an HMAC-SHA256 signed token for secure image streaming via <img> tags.
 *
 * Token format: <expiresAt>.<userId>.<userRole>.<hmacSignature>
 *
 * @param {string} photoId - Photo ObjectId string
 * @param {string} userId - User requesting the URL
 * @param {string} userRole - User's role
 * @param {number} ttlSeconds - Token validity window (default 15 minutes = 900s)
 * @returns {string} Signed token
 */
function generateSignedPhotoToken(photoId, userId, userRole, ttlSeconds = 900) {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  const secret = getPhotoSigningSecret();
  const payload = `${photoId}:${userId}:${userRole}:${expiresAt}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  return `${expiresAt}.${userId}.${userRole}.${signature}`;
}

/**
 * Verifies HMAC signed photo token.
 *
 * @param {string} photoId - Photo ObjectId string
 * @param {string} token - Signed token
 * @returns {{ valid: boolean, userId?: string, userRole?: string, error?: string }}
 */
function verifyPhotoToken(photoId, token) {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token missing or invalid format' };
  }

  const parts = token.split('.');
  if (parts.length !== 4) {
    return { valid: false, error: 'Invalid token structure' };
  }

  const [expiresAtStr, userId, userRole, signature] = parts;
  const expiresAt = parseInt(expiresAtStr, 10);

  if (isNaN(expiresAt) || Date.now() > expiresAt) {
    return { valid: false, error: 'Token has expired' };
  }

  const secret = getPhotoSigningSecret();
  const expectedPayload = `${photoId}:${userId}:${userRole}:${expiresAtStr}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(expectedPayload).digest('hex');

  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSig, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return { valid: false, error: 'Invalid HMAC signature' };
  }

  return { valid: true, userId, userRole, expiresAt };
}

/**
 * Generates complete signed URL for photo access.
 */
function generateSignedPhotoUrl(photoId, userId, userRole, ttlSeconds = 900) {
  const token = generateSignedPhotoToken(photoId.toString(), userId.toString(), userRole, ttlSeconds);
  return `/api/photos/${photoId}?token=${token}`;
}

/**
 * Creates a Photo document in MongoDB.
 */
async function createPhotoRecord({
  filename,
  originalName,
  mimeType,
  sizeBytes,
  storagePath,
  ownerId,
  entityType,
  entityId = null,
  accessRoles = [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
  isPublic = false,
}) {
  return await Photo.create({
    filename,
    originalName,
    mimeType,
    sizeBytes,
    storagePath,
    ownerId,
    entityType,
    entityId,
    accessRoles,
    isPublic,
  });
}

module.exports = {
  stripExifAndSave,
  generateSignedPhotoToken,
  verifyPhotoToken,
  generateSignedPhotoUrl,
  createPhotoRecord,
  getPhotoSigningSecret,
  UPLOADS_DIR,
};

