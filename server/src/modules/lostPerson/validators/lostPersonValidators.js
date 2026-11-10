const { z } = require('zod');
const { GENDER, AUDIT_ENTITY_TYPE } = require('../../../constants/lostPersonConstants');

const createCaseSchema = z.object({
  familyMemberId: z.string().optional().nullable(),
  name: z.string().min(1, 'Name is required if not pre-registered').optional(),
  age: z.coerce.number().min(0, 'Age cannot be negative').optional(),
  gender: z.enum(Object.values(GENDER)).optional(),
  clothingDescription: z.string().optional(),
  contactPhone: z.string().optional(),
  lastSeenLocationDescription: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  idempotencyKey: z.string().optional(),
});

const createFoundPersonSchema = z.object({
  estimatedAge: z.coerce.number().min(0).optional().nullable(),
  gender: z.enum(Object.values(GENDER)).default(GENDER.OTHER),
  description: z.string().min(3, 'Detailed description is required'),
  currentCustodyPoint: z.string().min(1, 'Custody zone/point is required'),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  locationDescription: z.string().optional(),
});

const verifyHandoverSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'Handover OTP must be exactly 6 digits'),
  notes: z.string().optional(),
});

const reviewMatchSchema = z.object({
  notes: z.string().optional(),
  rejectionReason: z.string().optional(),
});

const custodyTransferSchema = z.object({
  newCustodyLocation: z.string().min(1, 'New custody location is required'),
  newZoneId: z.string().optional().nullable(),
  transferredToUserId: z.string().optional().nullable(),
  notes: z.string().optional(),
});

const cancelCaseSchema = z.object({
  reason: z.string().min(3, 'Cancellation reason is required'),
});

const updateSystemConfigSchema = z.object({
  matchingThresholdHigh: z.coerce.number().min(50, 'High threshold must be at least 50%').max(100, 'High threshold cannot exceed 100%').optional(),
  matchingThresholdLow: z.coerce.number().min(30, 'Low threshold must be at least 30%').max(90, 'Low threshold cannot exceed 90%').optional(),
  escalationTimeoutMinutes: z.coerce.number().min(1, 'Escalation timeout must be at least 1 min').max(1440, 'Escalation timeout cannot exceed 24 hours').optional(),
  retentionDaysClosedCases: z.coerce.number().min(1, 'Retention period must be at least 1 day').max(365, 'Retention period cannot exceed 365 days').optional(),
  maxHandoverOtpAttempts: z.coerce.number().min(1, 'Max OTP attempts must be at least 1').max(10, 'Max OTP attempts cannot exceed 10').optional(),
  handoverOtpExpiryMinutes: z.coerce.number().min(5, 'OTP expiry must be at least 5 min').max(1440, 'OTP expiry cannot exceed 24 hours').optional(),
  reviewerLockTimeoutSeconds: z.coerce.number().min(10, 'Reviewer lock must be at least 10 sec').max(300, 'Reviewer lock cannot exceed 5 min').optional(),
  jobLockTimeoutSeconds: z.coerce.number().min(15, 'Job lock must be at least 15 sec').max(600, 'Job lock cannot exceed 10 min').optional(),
}).refine((data) => {
  if (data.matchingThresholdHigh !== undefined && data.matchingThresholdLow !== undefined) {
    return data.matchingThresholdHigh >= data.matchingThresholdLow;
  }
  return true;
}, {
  message: 'High matching threshold must be greater than or equal to low matching threshold',
  path: ['matchingThresholdHigh'],
});

const anonymizeCaseSchema = z.object({
  reason: z.string().min(3, 'Anonymisation reason must be at least 3 characters').optional(),
  force: z.boolean().optional().default(false),
});

const queryAuditLogsSchema = z.object({
  actorId: z.string().optional(),
  action: z.string().optional(),
  entityType: z.enum(Object.values(AUDIT_ENTITY_TYPE)).optional(),
  entityId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

module.exports = {
  createCaseSchema,
  createFoundPersonSchema,
  verifyHandoverSchema,
  reviewMatchSchema,
  custodyTransferSchema,
  cancelCaseSchema,
  updateSystemConfigSchema,
  anonymizeCaseSchema,
  queryAuditLogsSchema,
};

