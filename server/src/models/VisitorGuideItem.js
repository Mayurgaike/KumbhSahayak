const mongoose = require('mongoose');

const visitorGuideItemSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['hotel', 'temple', 'event', 'transport', 'facility'],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    area: {
      type: String,
      enum: ['panchvati', 'trimbak', 'nashik_city', 'nashik_road', 'tapovan', 'ramkund', 'all'],
      default: 'panchvati',
      index: true,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    priceRange: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    timings: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    routeNumber: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    stopsSummary: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    eventDate: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    isHighlight: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

visitorGuideItemSchema.index({ category: 1, area: 1, isActive: 1 });

module.exports = mongoose.model('VisitorGuideItem', visitorGuideItemSchema);
