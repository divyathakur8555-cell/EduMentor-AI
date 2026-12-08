
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const {
  generateTutorReply,
  inferTopicFromPrompt,
} = require('./aiService');

/**
 * Shared message-processing pipeline for REST API and Socket.IO.
 *
 * Responsibilities:
 * - Validate incoming messages.
 * - Find or create the user's conversation.
 * - Save the user's message.
 * - Generate an AI tutor response.
 * - Save the AI response.
 * - Update conversation metadata.
 * - Update user activity.
 * - Record analytics events.
 */
async function processChatTurn({
  user,
  conversationId,
  content,
  category,
  subject,
  onUserMessageCreated,
}) {
  // --------------------------------------------------
  // 1. VALIDATE INPUT
  // --------------------------------------------------

  if (!user || !user._id) {
    const error = new Error('Authentication is required.');
    error.status = 401;
    throw error;
  }

  const cleanContent = String(content || '').trim();

  if (!cleanContent) {
    const error = new Error('Message content cannot be empty.');
    error.status = 400;
    throw error;
  }

  if (cleanContent.length > 10000) {
    const error = new Error('Message is too long. Maximum length is 10000 characters.');
    error.status = 400;
    throw error;
  }

  // --------------------------------------------------
  // 2. DETERMINE CATEGORY AND SUBJECT
  // --------------------------------------------------

  const activeCategory =
    category ||
    user.preferences?.defaultCategory ||
    'concept';

  const activeSubject =
    subject ||
    inferTopicFromPrompt(cleanContent) ||
    'General Studies';

  // --------------------------------------------------
  // 3. FIND OR CREATE CONVERSATION
  // --------------------------------------------------

  let conversation;

  if (conversationId) {
    if (!Conversation.db.base.Types.ObjectId.isValid(conversationId)) {
      const error = new Error('Invalid conversation ID.');
      error.status = 400;
      throw error;
    }

    conversation = await Conversation.findOne({
      _id: conversationId,
      userId: user._id,
      isArchived: false,
    });

    if (!conversation) {
      const error = new Error(
        'Study session not found or you do not have permission to access it.'
      );
      error.status = 404;
      throw error;
    }
  } else {
    conversation = await Conversation.create({
      userId: user._id,
      title: cleanContent.slice(0, 60),
      subject: activeSubject,
      category: activeCategory,
    });
  }

  // --------------------------------------------------
  // 4. SAVE USER MESSAGE
  // --------------------------------------------------

  const userMessage = await Message.create({
    conversationId: conversation._id,
    userId: user._id,
    sender: 'user',
    content: cleanContent,
    category: activeCategory,
    subject: activeSubject,
  });

  // Notify Socket.IO listeners if a callback was provided.
  if (typeof onUserMessageCreated === 'function') {
    try {
      await onUserMessageCreated({
        conversation,
        userMessage,
      });
    } catch (callbackError) {
      console.error(
        '[Chat Service] User message callback failed:',
        callbackError.message
      );
    }
  }

  // --------------------------------------------------
  // 5. LOAD PREVIOUS CONVERSATION HISTORY
  // --------------------------------------------------

  const recentHistory = await Message.find({
    conversationId: conversation._id,
    userId: user._id,
  })
    .sort({ createdAt: -1 })
    .limit(11)
    .lean();

  // Reverse to restore chronological order.
  // Exclude the current user message because it is sent separately.
  const priorContext = recentHistory
    .reverse()
    .filter(
      (message) =>
        message._id.toString() !== userMessage._id.toString()
    );

  // --------------------------------------------------
  // 6. GENERATE AI RESPONSE
  // --------------------------------------------------

  const aiResult = await generateTutorReply({
    prompt: cleanContent,
    history: priorContext,
    userPreferences: user.preferences || {},
    category: activeCategory,
    subject: activeSubject,
  });

  if (!aiResult || !aiResult.content) {
    const error = new Error(
      'The AI tutor could not generate a response. Please try again.'
    );
    error.status = 503;
    throw error;
  }

  // --------------------------------------------------
  // 7. SAVE AI MESSAGE
  // --------------------------------------------------

  const aiMessage = await Message.create({
    conversationId: conversation._id,
    userId: user._id,
    sender: 'ai',
    content: aiResult.content,
    category: activeCategory,
    subject: activeSubject,
    metadata: {
      model: aiResult.model || 'builtin-tutor-v2',
      tokensUsed: aiResult.tokensUsed || 0,
      responseTimeMs: aiResult.responseTimeMs || 0,
      cached: Boolean(aiResult.cached),
      mode: aiResult.mode || 'builtin_tutor',
    },
  });

  // --------------------------------------------------
  // 8. UPDATE CONVERSATION
  // --------------------------------------------------

  conversation.messageCount =
    (conversation.messageCount || 0) + 2;

  conversation.lastMessageAt = new Date();
  conversation.category = activeCategory;

  if (activeSubject && activeSubject !== 'General') {
    conversation.subject = activeSubject;
  }

  if (conversation.title === 'New Study Session') {
    conversation.title = cleanContent.slice(0, 60);
  }

  await conversation.save();

  // --------------------------------------------------
  // 9. UPDATE USER ACTIVITY
  // --------------------------------------------------

  await User.findByIdAndUpdate(user._id, {
    lastActiveAt: new Date(),
  });

  // --------------------------------------------------
  // 10. RECORD ANALYTICS
  // --------------------------------------------------

  try {
    await AnalyticsEvent.insertMany(
      [
        {
          userId: user._id,
          eventType: 'chat_message',
          category: activeCategory,
          subject: activeSubject,
        },
        {
          userId: user._id,
          eventType: 'ai_response',
          category: activeCategory,
          subject: activeSubject,
          responseTimeMs: aiResult.responseTimeMs || 0,
          cached: Boolean(aiResult.cached),
        },
      ],
      {
        ordered: false,
      }
    );
  } catch (analyticsError) {
    // Analytics failures should not prevent the chat response.
    console.warn(
      '[Chat Service] Analytics insert warning:',
      analyticsError.message
    );
  }

  // --------------------------------------------------
  // 11. RETURN RESULT
  // --------------------------------------------------

  return {
    conversation,
    userMessage,
    aiMessage,
  };
}

module.exports = {
  processChatTurn,
};
