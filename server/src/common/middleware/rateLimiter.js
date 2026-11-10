/**
 * Declarative Rate Limiting Middleware
 * Protects critical endpoints against brute-force attacks, scanning abuse, and spam.
 */

const rateLimit = require('express-rate-limit');
const config = require('../config/appConfig');
const { ERROR_CODES } = require('../../constants/lostPersonConstants');

function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message: message || 'Too many requests. Please slow down and try again later.',
        },
      });
    },
  });
}

// 1. QR Scan Rate Limiter (Default: 10 scans / min per IP)
const qrScanLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: config.rateLimits.qrScanPerMinute || 10,
  message: 'QR scan rate limit reached. Please wait a minute before scanning again.',
});

// 2. Case & Found Person Creation Limiter (Default: 5 reports / min)
const reportCreateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: config.rateLimits.reportCreatePerMinute || 5,
  message: 'Report submission rate limit exceeded. Please wait a minute before submitting another report.',
});

// 3. Handover OTP Verification Limiter (3 attempts per 15 mins)
const handoverOtpLimiter = createLimiter({
  windowMs: config.rateLimits.handoverAttemptsWindowMinutes * 60 * 1000,
  max: 5,
  message: 'Too many handover verification attempts. Please wait 15 minutes.',
});

// 4. Auth Login Limiter (10 attempts per 15 mins)
const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});

module.exports = {
  createLimiter,
  qrScanLimiter,
  reportCreateLimiter,
  handoverOtpLimiter,
  loginLimiter,
};

