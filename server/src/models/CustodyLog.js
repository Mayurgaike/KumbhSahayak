const mongoose = require('mongoose');
const { CUSTODY_ACTION } = require('../constants/lostPersonConstants');

const custodyLogSchema = new mongoose.Schema(
  {
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostPersonCase',
      default: null,
    },
    foundPersonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundPerson',
      default: null,
    },
    handlerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Handler ID is required'],
    },
    custodyLocation: {
      type: String,
      required: [true, 'Custody location is required'],
      trim: true,
    },
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      default: null,
    },
    transferredTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      enum: Object.values(CUSTODY_ACTION),
      required: true,
      default: CUSTODY_ACTION.INTAKE,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

custodyLogSchema.index({ caseId: 1 });
custodyLogSchema.index({ foundPersonId: 1 });
custodyLogSchema.index({ handlerId: 1 });
custodyLogSchema.index({ timestamp: -1 });

const CustodyLog = mongoose.model('CustodyLog', custodyLogSchema);

module.exports = CustodyLog;

