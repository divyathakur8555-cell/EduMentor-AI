const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New Study Session',
      trim: true,
      maxlength: 120,
    },
    subject: {
      type: String,
      default: 'General',
      trim: true,
      maxlength: 60,
    },
    category: {
      type: String,
      enum: ['concept', 'problem_solver', 'quiz', 'exam_prep', 'coding', 'casual'],
      default: 'concept',
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Compound index optimizes fetching sorted session lists per learner.
conversationSchema.index({ userId: 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
