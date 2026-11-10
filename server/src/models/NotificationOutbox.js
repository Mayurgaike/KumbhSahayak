const mongoose = require('mongoose');

const notificationOutboxSchema = new mongoose.Schema(
  {
    recipientPhone: {
      type: String,
      required: true,
      trim: true,
    },
    recipientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    channel: {
      type: String,
      enum: ['in_app', 'sms'],
      required: true,
      default: 'in_app',
    },
    templateId: {
      type: String,
      required: true,
      trim: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
      required: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MatchCandidate',
      default: null,
    },
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostPersonCase',
      default: null,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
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

notificationOutboxSchema.index({ status: 1, createdAt: 1 });
notificationOutboxSchema.index({ matchId: 1 });
notificationOutboxSchema.index({ caseId: 1 });

const NotificationOutbox = mongoose.model('NotificationOutbox', notificationOutboxSchema);

module.exports = NotificationOutbox;

