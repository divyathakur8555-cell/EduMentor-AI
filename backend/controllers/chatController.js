const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { processChatTurn } = require('../services/chatService');

async function getConversations(req, res, next) {
  try {
    const conversations = await Conversation.find({
      userId: req.user._id,
      isArchived: false,
    })
      .sort({ lastMessageAt: -1 })
      .limit(50)
      .lean();

    return res.json({ conversations });
  } catch (err) {
    next(err);
  }
}

async function createConversation(req, res, next) {
  try {
    const { title, subject, category } = req.body || {};
    const conversation = await Conversation.create({
      userId: req.user._id,
      title: title?.trim() || 'New Study Session',
      subject: subject?.trim() || 'General',
      category: category || req.user.preferences?.defaultCategory || 'concept',
    });

    return res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
}

async function getConversationMessages(req, res, next) {
  try {
    const { id } = req.params;
    const conversation = await Conversation.findOne({ _id: id, userId: req.user._id }).lean();

    if (!conversation) {
      return res.status(404).json({ error: 'Study session not found.' });
    }

    const messages = await Message.find({ conversationId: id, userId: req.user._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.json({ conversation, messages });
  } catch (err) {
    next(err);
  }
}

async function deleteConversation(req, res, next) {
  try {
    const { id } = req.params;
    const conversation = await Conversation.findOneAndDelete({ _id: id, userId: req.user._id });

    if (!conversation) {
      return res.status(404).json({ error: 'Study session not found.' });
    }

    await Message.deleteMany({ conversationId: id, userId: req.user._id });
    return res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const { conversationId, content, category, subject } = req.body;
    const result = await processChatTurn({
      user: req.user,
      conversationId,
      content,
      category,
      subject,
    });

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function rateMessage(req, res, next) {
  try {
    const { messageId } = req.params;
    const { score, helpful, feedback } = req.body;

    const message = await Message.findOne({
      _id: messageId,
      userId: req.user._id,
      sender: 'ai',
    });

    if (!message) {
      return res.status(404).json({ error: 'AI message not found.' });
    }

    message.rating = {
      score: score ?? (helpful ? 5 : 2),
      helpful: helpful ?? score >= 4,
      feedback: feedback?.trim() || '',
      ratedAt: new Date(),
    };
    await message.save();

    await AnalyticsEvent.create({
      userId: req.user._id,
      eventType: 'rating_submitted',
      category: message.category,
      subject: message.subject,
      ratingScore: message.rating.score,
    });

    return res.json({ message });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getConversations,
  createConversation,
  getConversationMessages,
  deleteConversation,
  sendMessage,
  rateMessage,
};
