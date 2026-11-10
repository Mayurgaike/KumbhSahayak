const mongoose = require('mongoose');
const { DEFAULT_CONFIG } = require('../constants/lostPersonConstants');

const systemConfigSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'GLOBAL_CONFIG',
      unique: true,
      required: true,
    },
    matchingThresholdHigh: {
      type: Number,
      default: DEFAULT_CONFIG.MATCHING_THRESHOLD_HIGH,
      min: [50, 'High threshold must be at least 50%'],
      max: [100, 'High threshold cannot exceed 100%'],
    },
    matchingThresholdLow: {
      type: Number,
      default: DEFAULT_CONFIG.MATCHING_THRESHOLD_LOW,
      min: [30, 'Low threshold must be at least 30%'],
      max: [90, 'Low threshold cannot exceed 90%'],
    },
    escalationTimeoutMinutes: {
      type: Number,
      default: DEFAULT_CONFIG.ESCALATION_TIMEOUT_MINUTES,
      min: [1, 'Escalation timeout must be at least 1 minute'],
      max: [1440, 'Escalation timeout cannot exceed 24 hours'],
    },
    retentionDaysClosedCases: {
      type: Number,
      default: DEFAULT_CONFIG.RETENTION_DAYS_CLOSED_CASES,
      min: [1, 'Retention period must be at least 1 day'],
      max: [365, 'Retention period cannot exceed 365 days'],
    },
    maxHandoverOtpAttempts: {
      type: Number,
      default: DEFAULT_CONFIG.MAX_HANDOVER_OTP_ATTEMPTS,
      min: [1, 'Max OTP attempts must be at least 1'],
      max: [10, 'Max OTP attempts cannot exceed 10'],
    },
    handoverOtpExpiryMinutes: {
      type: Number,
      default: DEFAULT_CONFIG.HANDOVER_OTP_EXPIRY_MINUTES,
      min: [5, 'OTP expiry must be at least 5 minutes'],
      max: [1440, 'OTP expiry cannot exceed 24 hours'],
    },
    reviewerLockTimeoutSeconds: {
      type: Number,
      default: DEFAULT_CONFIG.REVIEWER_LOCK_TIMEOUT_SECONDS,
      min: [10, 'Reviewer lock must be at least 10 seconds'],
      max: [300, 'Reviewer lock cannot exceed 5 minutes'],
    },
    jobLockTimeoutSeconds: {
      type: Number,
      default: DEFAULT_CONFIG.JOB_LOCK_TIMEOUT_SECONDS,
      min: [15, 'Job lock must be at least 15 seconds'],
      max: [600, 'Job lock cannot exceed 10 minutes'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Helper static method to get or create the singleton config
systemConfigSchema.statics.getGlobalConfig = async function () {
  let config = await this.findOne({ singletonKey: 'GLOBAL_CONFIG' });
  if (!config) {
    config = await this.create({ singletonKey: 'GLOBAL_CONFIG' });
  }
  return config;
};

const SystemConfig = mongoose.model('SystemConfig', systemConfigSchema);

module.exports = SystemConfig;

