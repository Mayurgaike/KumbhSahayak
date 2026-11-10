const mongoose = require('mongoose');
const { GENDER, CONSENT_STATUS } = require('../constants/lostPersonConstants');

const consentSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(CONSENT_STATUS),
      default: CONSENT_STATUS.LEGACY_UNVERIFIED,
      required: true,
    },
    given: {
      type: Boolean,
      default: false,
      required: true,
    },
    timestamp: {
      type: Date,
      default: null,
    },
    guardianName: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { _id: false }
);

const familyMemberSchema = new mongoose.Schema(
  {
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Registered-by user is required'],
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
    },
    gender: {
      type: String,
      enum: Object.values(GENDER),
      default: GENDER.OTHER,
      required: [true, 'Gender is required'],
    },
    guardianName: {
      type: String,
      trim: true,
      default: null,
    },
    guardianContact: {
      type: String,
      required: [true, 'Guardian contact is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    medicalNotes: {
      type: String,
      trim: true,
      default: null,
    },
    registrationPoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      default: null,
    },
    consent: {
      type: consentSchema,
      default: () => ({ status: CONSENT_STATUS.LEGACY_UNVERIFIED, given: false }),
    },
    photoUrl: {
      type: String,
      default: null,
    },
    photoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
      default: null,
    },
    opaqueToken: {
      type: String,
      trim: true,
    },
    digitalQR: {
      type: String,
      trim: true,
    },
    passphrase: {
      type: String,
      select: false,
      default: null,
    },
    faceEmbeddings: {
      type: [[Number]],
      default: [],
    },
    physicalBandIssued: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
familyMemberSchema.index(
  { opaqueToken: 1 },
  {
    unique: true,
    partialFilterExpression: { opaqueToken: { $type: 'string' } },
  }
);
familyMemberSchema.index(
  { digitalQR: 1 },
  {
    unique: true,
    partialFilterExpression: { digitalQR: { $type: 'string' } },
  }
);
familyMemberSchema.index({ registeredBy: 1 });
familyMemberSchema.index({ registrationPoint: 1 });

const FamilyMember = mongoose.model('FamilyMember', familyMemberSchema);

module.exports = FamilyMember;
