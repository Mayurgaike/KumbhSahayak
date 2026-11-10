const mongoose = require('mongoose');
const { GENDER } = require('../constants/lostPersonConstants');

const foundPersonSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reported-by volunteer/admin is required'],
    },
    photoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
      default: null,
    },
    photoUrl: {
      type: String,
      default: null,
    },
    faceEmbeddings: {
      type: [[Number]],
      default: [],
    },
    gender: {
      type: String,
      enum: Object.values(GENDER),
      default: GENDER.OTHER,
    },
    estimatedAge: {
      type: Number,
      min: [0, 'Estimated age cannot be negative'],
      default: null,
    },
    description: {
      type: String,
      trim: true,
      required: [true, 'Description of found person is required'],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [73.785, 19.998],
      },
      description: {
        type: String,
        trim: true,
        default: null,
      },
    },
    currentCustodyPoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      required: [true, 'Current custody sector/point is required'],
    },
    custodyOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['unmatched', 'matched', 'handed_over'],
      default: 'unmatched',
    },
    matchedCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostPersonCase',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

foundPersonSchema.index({ status: 1 });
foundPersonSchema.index({ currentCustodyPoint: 1 });
foundPersonSchema.index({ reportedBy: 1 });
foundPersonSchema.index({ createdAt: -1 });

const FoundPerson = mongoose.model('FoundPerson', foundPersonSchema);

module.exports = FoundPerson;

