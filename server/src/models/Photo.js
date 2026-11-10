const mongoose = require('mongoose');
const { ROLES } = require('../constants/lostPersonConstants');

const photoSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    originalName: {
      type: String,
      trim: true,
      default: null,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['image/jpeg', 'image/png', 'image/webp'],
    },
    sizeBytes: {
      type: Number,
      required: true,
      max: [5 * 1024 * 1024, 'Image size cannot exceed 5MB'],
    },
    storagePath: {
      type: String,
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    entityType: {
      type: String,
      enum: ['family_member', 'lost_case', 'found_person', 'manual_search'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    accessRoles: {
      type: [{
        type: String,
        enum: Object.values(ROLES),
      }],
      default: [ROLES.VOLUNTEER, ROLES.ADMIN, ROLES.SUPERADMIN],
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    faceDetected: {
      type: Boolean,
      default: null,
    },
    faceCount: {
      type: Number,
      default: 0,
    },
    blurScore: {
      type: Number,
      default: null,
    },
    brightnessScore: {
      type: Number,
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
  },
  {
    timestamps: true,
  }
);

photoSchema.index({ ownerId: 1 });
photoSchema.index({ entityType: 1, entityId: 1 });

const Photo = mongoose.model('Photo', photoSchema);

module.exports = Photo;

