const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function getQrSigningSecret() {
  const secret = process.env.QR_SIGNING_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('QR_SIGNING_SECRET must be configured in production');
    }
    return 'kumbh_qr_secure_signing_secret_2027';
  }
  return secret;
}

/**
 * Generates an opaque, HMAC-SHA256 signed wristband token.
 * Format: `<uuidv4>.<hmacSignature>`
 * Contains ZERO personal data, ZERO database IDs, and is non-guessable.
 */
function generateOpaqueQRToken() {
  const secret = getQrSigningSecret();
  const rawId = crypto.randomUUID();
  const signature = crypto.createHmac('sha256', secret).update(rawId).digest('hex');
  return `${rawId}.${signature}`;
}

/**
 * Verifies the integrity and authenticity of an opaque QR token.
 * Returns the raw opaque UUID string on success, throws Error on invalid/tampered token.
 */
function verifyOpaqueQRToken(tokenString) {
  if (!tokenString || typeof tokenString !== 'string') {
    throw new Error('Invalid token format');
  }

  const parts = tokenString.split('.');
  if (parts.length !== 2) {
    throw new Error('Invalid token structure');
  }

  const [rawId, receivedSignature] = parts;
  const secret = getQrSigningSecret();
  const expectedSignature = crypto.createHmac('sha256', secret).update(rawId).digest('hex');

  const receivedBuf = Buffer.from(receivedSignature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');

  if (receivedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(receivedBuf, expectedBuf)) {
    throw new Error('Invalid or tampered QR token signature');
  }

  return rawId;
}

/**
 * Legacy JWT generation - deprecated, uses QR_SIGNING_SECRET
 */
function generateDigitalQR(familyMemberId) {
  const secret = getQrSigningSecret();
  return jwt.sign(
    {
      type: 'family_qr',
      id: String(familyMemberId),
    },
    secret
  );
}

/**
 * Legacy JWT verification
 */
function verifyDigitalQR(token) {
  const secret = getQrSigningSecret();
  const decoded = jwt.verify(token, secret);
  if (decoded.type !== 'family_qr') {
    throw new Error('Invalid token type');
  }
  return decoded;
}

module.exports = {
  generateOpaqueQRToken,
  verifyOpaqueQRToken,
  generateDigitalQR,
  verifyDigitalQR,
};
