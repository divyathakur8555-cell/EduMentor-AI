const mongoose = require('mongoose');

const analyticsEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: ['chat_message', 'ai_response', 'rating_submitted', 'user_login', 'user_signup'],
      required: true,
      index: true,
    },
    category: {
      type: String,
      default: 'concept',
    },
    subject: {
      type: String,
      default: 'General',
    },
    responseTimeMs: {
      type: Number,
      default: 0,
    },
    cached: {
      type: Boolean,
      default: false,
    },
    ratingScore: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

analyticsEventSchema.index({ createdAt: -1, eventType: 1 });

module.exports = mongoose.model('AnalyticsEvent', analyticsEventSchema);
