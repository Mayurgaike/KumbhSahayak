/**
 * Validated Application Configuration Module (Fail-Fast on startup)
 * Single source of truth for all environment tunables, limits, timeouts, and secrets.
 */

require('dotenv').config();

function getEnv(key, defaultValue = undefined, isRequired = false) {
  const value = process.env[key];
  if (value === undefined || value === '') {
    if (isRequired && process.env.NODE_ENV === 'production') {
      throw new Error(`CRITICAL CONFIG ERROR: Required environment variable "${key}" is missing.`);
    }
    return defaultValue;
  }
  return value;
}

function getEnvInt(key, defaultValue) {
  const raw = getEnv(key);
  if (raw === undefined) return defaultValue;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function getEnvFloat(key, defaultValue) {
  const raw = getEnv(key);
  if (raw === undefined) return defaultValue;
  const parsed = parseFloat(raw);
  return isNaN(parsed) ? defaultValue : parsed;
}

const config = {
  env: getEnv('NODE_ENV', 'development'),
  port: getEnvInt('PORT', 5000),
  mongoUri: getEnv('MONGODB_URI', 'mongodb://localhost:27017/kumbh-mela-safety'),

  // Auth & Signing Secrets
  jwtSecret: getEnv('JWT_SECRET', 'kumbh_jwt_secret_dev_2027', true),
  jwtExpiry: getEnv('JWT_EXPIRES_IN', '1d'),
  qrSigningSecret: getEnv('QR_SIGNING_SECRET', 'kumbh_qr_wristband_signing_secret_2027', true),
  photoSigningSecret: getEnv('PHOTO_SIGNING_SECRET', 'kumbh_photo_secure_signing_secret_2027', true),
  internalServiceKey: getEnv('INTERNAL_SERVICE_KEY', 'kumbh_internal_service_mesh_key_2027', true),
  fastapiServiceUrl: getEnv('FASTAPI_SERVICE_URL', 'http://localhost:8000'),
  enableExternalAiService: getEnv('ENABLE_EXTERNAL_AI_SERVICE', 'false') === 'true',

  // Lost Person Tunables & Matching Engine
  matching: {
    thresholdHigh: getEnvFloat('MATCHING_THRESHOLD_HIGH', 80.0),
    thresholdLow: getEnvFloat('MATCHING_THRESHOLD_LOW', 60.0),
    jobLockTimeoutMs: getEnvInt('MATCHING_JOB_LOCK_TIMEOUT_MS', 60000), // 60s
    maxJobAttempts: getEnvInt('MATCHING_JOB_MAX_ATTEMPTS', 3),
    workerPollIntervalMs: getEnvInt('MATCHING_WORKER_POLL_INTERVAL_MS', 2000),
  },

  // Case Lifecycle & Escalation
  caseLifecycle: {
    escalationTimeoutMinutes: getEnvInt('CASE_AUTO_EXPIRE_MINUTES', 30),
    retentionDaysClosedCases: getEnvInt('RETENTION_DAYS_CLOSED_CASES', 30),
    reviewerLockTimeoutSeconds: getEnvInt('REVIEWER_LOCK_TIMEOUT_SECONDS', 30),
  },

  // Handover Verification & OTP
  handover: {
    otpLength: getEnvInt('HANDOVER_OTP_LENGTH', 6),
    otpExpiryMinutes: getEnvInt('HANDOVER_OTP_EXPIRY_MINUTES', 120), // 2 hours
    maxAttempts: getEnvInt('HANDOVER_MAX_ATTEMPTS', 3),
  },

  // Photos & Upload Limits
  uploads: {
    maxFileSizeBytes: getEnvInt('MAX_PHOTO_SIZE_BYTES', 5 * 1024 * 1024), // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    signedUrlTtlSeconds: getEnvInt('PHOTO_SIGNED_URL_TTL_SECONDS', 900), // 15 mins
  },

  // Rate Limiting
  rateLimits: {
    qrScanPerMinute: getEnvInt('RATE_LIMIT_QR_SCAN', 10),
    reportCreatePerMinute: getEnvInt('RATE_LIMIT_REPORT_CREATE', 5),
    handoverAttemptsWindowMinutes: 15,
  },

  // Pagination Defaults
  pagination: {
    defaultPage: 1,
    defaultLimit: 20,
    maxLimit: 100,
  },
};

module.exports = config;

