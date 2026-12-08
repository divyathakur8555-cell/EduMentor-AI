const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    score: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    helpful: {
      type: Boolean,
      default: null,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    ratedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sender: {
      type: String,
      enum: ['user', 'ai'],
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['concept', 'problem_solver', 'quiz', 'exam_prep', 'coding', 'casual'],
      default: 'concept',
    },
    subject: {
      type: String,
      default: 'General',
      trim: true,
    },
    metadata: {
      model: { type: String, default: 'builtin-tutor-v2' },
      tokensUsed: { type: Number, default: 0 },
      responseTimeMs: { type: Number, default: 0 },
      cached: { type: Boolean, default: false },
      mode: {
        type: String,
        enum: ['gemini', 'openai', 'groq', 'openrouter', 'ollama', 'free_ai', 'builtin_tutor'],
        default: 'builtin_tutor',
      },
    },
    rating: {
      type: ratingSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

// Compound index speeds up chronological message hydration per conversation.
messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ sender: 1, 'rating.score': 1 });

module.exports = mongoose.model('Message', messageSchema);