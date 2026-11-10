const mongoose = require('mongoose');
const { MATCH_STATUS, SIGHTING_SOURCE_TYPE } = require('../constants/lostPersonConstants');

const matchCandidateSchema = new mongoose.Schema(
  {
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostPersonCase',
      required: [true, 'Case ID is required'],
    },
    foundPersonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundPerson',
      default: null,
    },
    sourceType: {
      type: String,
      enum: Object.values(SIGHTING_SOURCE_TYPE),
      required: true,
      default: SIGHTING_SOURCE_TYPE.FOUND_PERSON,
    },
    confidenceScore: {
      type: Number,
      required: true,
      min: [0, 'Confidence score cannot be negative'],
      max: [100, 'Confidence score cannot exceed 100'],
    },
    status: {
      type: String,
      enum: Object.values(MATCH_STATUS),
      default: MATCH_STATUS.PENDING_REVIEW,
      required: true,
    },
    isWeakCandidate: {
      type: Boolean,
      default: false,
    },
    probePhotoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
      default: null,
    },
    candidatePhotoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewNotes: {
      type: String,
      trim: true,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index: prevents duplicate match rows between same case and found person
matchCandidateSchema.index(
  { caseId: 1, foundPersonId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      foundPersonId: { $type: 'objectId' },
    },
  }
);

matchCandidateSchema.index({ caseId: 1, status: 1 });
matchCandidateSchema.index({ status: 1, confidenceScore: -1 });
matchCandidateSchema.index({ lockedUntil: 1 });

const MatchCandidate = mongoose.model('MatchCandidate', matchCandidateSchema);

module.exports = MatchCandidate;

