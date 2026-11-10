const mongoose = require('mongoose');
const { CASE_STATUS, GENDER, ACTIVE_CASE_STATUSES } = require('../constants/lostPersonConstants');

const lostPersonCaseSchema = new mongoose.Schema(
  {
    familyMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyMember',
      default: null,
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Raised-by user is required'],
    },
    // Direct lost report fields (used when person wasn't pre-registered)
    name: {
      type: String,
      trim: true,
      default: null,
    },
    age: {
      type: Number,
      min: [0, 'Age cannot be negative'],
      default: null,
    },
    gender: {
      type: String,
      enum: Object.values(GENDER),
      default: null,
    },
    clothingDescription: {
      type: String,
      trim: true,
      default: null,
    },
    lastSeenLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [73.785, 19.998], // Nashik Kumbh default
      },
      description: {
        type: String,
        trim: true,
        default: null,
      },
    },
    lastSeenTime: {
      type: Date,
      default: Date.now,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: null,
    },
    referenceImage: {
      type: String,
      default: null,
    },
    photoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
      default: null,
    },
    faceEmbeddings: {
      type: [[Number]],
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(CASE_STATUS),
      default: CASE_STATUS.REPORTED,
      required: true,
    },
    matchedZone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      default: null,
    },
    matchedAt: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
    handoverCodeHash: {
      type: String,
      select: false,
      default: null,
    },
    handoverCodeExpires: {
      type: Date,
      select: false,
      default: null,
    },
    handoverAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: null,
    },
    escalatedAt: {
      type: Date,
      default: null,
    },
    reunitedAt: {
      type: Date,
      default: null,
    },
    reunitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isAnonymized: {
      type: Boolean,
      default: false,
    },
    anonymizedAt: {
      type: Date,
      default: null,
    },
    anonymizedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    version: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
lostPersonCaseSchema.index({ status: 1 });
lostPersonCaseSchema.index({ raisedBy: 1 });
lostPersonCaseSchema.index({ createdAt: -1 });
lostPersonCaseSchema.index({ isAnonymized: 1, status: 1 });

// Partial unique index: at most ONE active case per family member
lostPersonCaseSchema.index(
  { familyMemberId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      familyMemberId: { $type: 'objectId' },
      status: { $in: ACTIVE_CASE_STATUSES },
    },
  }
);

// Unique compound index: (raisedBy, idempotencyKey) prevents double-submission
lostPersonCaseSchema.index(
  { raisedBy: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: 'string' },
    },
  }
);

const LostPersonCase = mongoose.model('LostPersonCase', lostPersonCaseSchema);

module.exports = LostPersonCase;
