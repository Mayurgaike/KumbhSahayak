const mongoose = require('mongoose');
const { JOB_STATUS, JOB_TYPE } = require('../constants/lostPersonConstants');

const matchingJobSchema = new mongoose.Schema(
  {
    jobType: {
      type: String,
      enum: Object.values(JOB_TYPE),
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    targetType: {
      type: String,
      enum: ['case', 'found_person', 'photo'],
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(JOB_STATUS),
      default: JOB_STATUS.PENDING,
      required: true,
    },
    priority: {
      type: Number,
      default: 0,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    workerId: {
      type: String,
      default: null,
    },
    resultSummary: {
      candidateCount: { type: Number, default: 0 },
      highMatches: { type: Number, default: 0 },
      weakMatches: { type: Number, default: 0 },
    },
    error: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for atomic job claiming
matchingJobSchema.index({ status: 1, lockedUntil: 1, priority: -1, createdAt: 1 });
matchingJobSchema.index({ targetId: 1, jobType: 1 });

const MatchingJob = mongoose.model('MatchingJob', matchingJobSchema);

module.exports = MatchingJob;

