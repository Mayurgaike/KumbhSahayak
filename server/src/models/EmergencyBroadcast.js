const mongoose = require('mongoose');

const emergencyBroadcastSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: [true, 'Alert message is required'],
      trim: true,
      maxlength: 1000,
    },
    severity: {
      type: String,
      enum: ['warning', 'critical', 'evacuation'],
      default: 'critical',
    },
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      default: null, // null = All Zones broadcast
    },
    playSiren: {
      type: Boolean,
      default: true,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Issuer is required'],
    },
    issuedByRole: {
      type: String,
      enum: ['superadmin', 'admin', 'volunteer'],
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 60 * 1000), // 1 hour default
    },
  },
  {
    timestamps: true,
  }
);

emergencyBroadcastSchema.index({ isActive: 1, expiresAt: 1 });
emergencyBroadcastSchema.index({ createdAt: -1 });

const EmergencyBroadcast = mongoose.model('EmergencyBroadcast', emergencyBroadcastSchema);

module.exports = EmergencyBroadcast;
