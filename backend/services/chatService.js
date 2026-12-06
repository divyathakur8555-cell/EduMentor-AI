
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');

const {
  generateTutorReply,
  inferTopicFromPrompt,
} = require('./aiService');

/**
 * Safely record analytics without failing an otherwise successful chat.
 */
async function recordAnalytics(events) {
  try {
    await AnalyticsEvent.insertMany(events, {
      ordered: false,
    });
  } catch (error) {
    console.error('Chat analytics recording failed:', error);
  }
}

/**
 * Shared message-processing pipeline used by REST and Socket.IO.
 */
async function processChatTurn({
  user,
  conversationId,
  content,
  category,
  subject,
  onUserMessageCreated,
}) {
  // Validate authenticated user.
  if (!user || !user._id) {
    throw new Error('Authenticated user is required.');
  }

  // Validate message content.
  if (
    typeof content !== 'string' ||
    !content.trim()
  ) {
    throw new Error('Message content cannot be empty.');
  }

  const cleanContent = content.trim();

  if (cleanContent.length > 10000) {
    throw new Error('Message cannot exceed 10000 characters.');
  }

  // Validate optional fields.
  if (
    category !== undefined &&
    typeof category !== 'string'
  ) {
    throw new Error('Invalid chat category.');
  }

  if (
    subject !== undefined &&
    typeof subject !== 'string'
  ) {
    throw new Error('Invalid subject.');
  }

  if (conversationId) {
    if (
      typeof conversationId !== 'string' ||
      !/^[a-f\d]{24}$/i.test(conversationId)
    ) {
      throw new Error('Invalid conversation ID.');
    }
  }

  const activeCategory =
    category?.trim() ||
    user.preferences?.defaultCategory ||
    'concept';

  const activeSubject =
    subject?.trim() ||
    inferTopicFromPrompt(cleanContent) ||
    'General';

  let conversation = null;

  // Find an existing conversation belonging to this user.
  if (conversationId) {
    conversation = await Conversation.findOne({
      _id: conversationId,
      userId: user._id,
    });

    if (!conversation) {
      throw new Error('Conversation not found.');
    }
  }

  // Create a new conversation if one was not supplied.
  if (!conversation) {
    conversation = await Conversation.create({
      userId: user._id,
      title: cleanContent.slice(0, 60),
      subject: activeSubject,
      category: activeCategory,
    });
  }

  // Save the user's message.
  const userMessage = await Message.create({
    conversationId: conversation._id,
    userId: user._id,
    sender: 'user',
    content: cleanContent,
    category: activeCategory,
    subject: activeSubject,
  });

  // Notify Socket.IO clients when the user message is saved.
  if (typeof onUserMessageCreated === 'function') {
    try {
      onUserMessageCreated({
        conversation,
        userMessage,
      });
    } catch (error) {
      console.error('User message callback failed:', error);
    }
  }

  // Retrieve recent conversation history.
  const recentHistory = await Message.find({
    conversationId: conversation._id,
    userId: user._id,
  })
    .sort({ createdAt: -1 })
    .limit(11)
    .lean();

  // Exclude the current message from prior context.
  const priorContext = recentHistory
    .reverse()
    .filter(
      (message) =>
        message._id.toString() !== userMessage._id.toString()
    );

  // Generate AI tutor response.
  const aiResult = await generateTutorReply({
    prompt: cleanContent,
    history: priorContext,
    userPreferences: user.preferences,
    category: activeCategory,
    subject: activeSubject,
  });

  // Validate AI service response.
  if (
    !aiResult ||
    typeof aiResult.content !== 'string' ||
    !aiResult.content.trim()
  ) {
    throw new Error('The AI tutor returned an empty response.');
  }

  // Save AI response.
  const aiMessage = await Message.create({
    conversationId: conversation._id,
    userId: user._id,
    sender: 'ai',
    content: aiResult.content.trim(),
    category: activeCategory,
    subject: activeSubject,
    metadata: {
      model: aiResult.model || 'unknown',
      tokensUsed: aiResult.tokensUsed || 0,
      responseTimeMs: aiResult.responseTimeMs || 0,
      cached: Boolean(aiResult.cached),
      mode: aiResult.mode || 'standard',
    },
  });

  // Update conversation metadata.
  conversation.messageCount =
    (conversation.messageCount || 0) + 2;

  conversation.lastMessageAt = new Date();
  conversation.category = activeCategory;

  if (
    activeSubject &&
    activeSubject !== 'General'
  ) {
    conversation.subject = activeSubject;
  }

  if (
    !conversation.title ||
    conversation.title === 'New Study Session'
  ) {
    conversation.title = cleanContent.slice(0, 60);
  }

  await conversation.save();

  // Update user activity.
  await User.findByIdAndUpdate(user._id, {
    $set: {
      lastActiveAt: new Date(),
    },
  });

  // Record analytics separately so analytics failures do not
  // turn a successfully generated answer into a failed request.
  await recordAnalytics([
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
  ]);

  return {
    conversation,
    userMessage,
    aiMessage,
  };
}

module.exports = {
  processChatTurn,
};
