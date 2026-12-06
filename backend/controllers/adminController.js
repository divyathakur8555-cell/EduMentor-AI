const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const cacheService = require('../services/cacheService');

async function getAnalyticsOverview(req, res, next) {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers7d,
      totalConversations,
      totalMessages,
      aiPerfAgg,
      ratingAgg,
      categoryBreakdown,
      dailyActivity,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActiveAt: { $gte: sevenDaysAgo } }),
      Conversation.countDocuments(),
      Message.countDocuments(),
      Message.aggregate([
        { $match: { sender: 'ai' } },
        {
          $group: {
            _id: null,
            totalAiResponses: { $sum: 1 },
            avgResponseTimeMs: { $avg: '$metadata.responseTimeMs' },
            cachedResponses: {
              $sum: { $cond: [{ $eq: ['$metadata.cached', true] }, 1, 0] },
            },
          },
        },
      ]),
      Message.aggregate([
        { $match: { sender: 'ai', 'rating.score': { $ne: null } } },
        {
          $group: {
            _id: null,
            ratedCount: { $sum: 1 },
            avgRating: { $avg: '$rating.score' },
            helpfulCount: {
              $sum: { $cond: [{ $eq: ['$rating.helpful', true] }, 1, 0] },
            },
          },
        },
      ]),
      Message.aggregate([
        { $match: { sender: 'user' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo }, eventType: 'chat_message' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            messages: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.find()
        .sort({ lastActiveAt: -1 })
        .limit(10)
        .select('name email role preferences.difficultyLevel lastActiveAt createdAt')
        .lean(),
    ]);

    const aiPerf = aiPerfAgg[0] || {
      totalAiResponses: 0,
      avgResponseTimeMs: 0,
      cachedResponses: 0,
    };

    const ratings = ratingAgg[0] || {
      ratedCount: 0,
      avgRating: 0,
      helpfulCount: 0,
    };

    return res.json({
      summary: {
        totalUsers,
        activeUsers7d,
        totalConversations,
        totalMessages,
        totalAiResponses: aiPerf.totalAiResponses,
        avgResponseTimeMs: Math.round(aiPerf.avgResponseTimeMs || 0),
        avgRating: Number((ratings.avgRating || 0).toFixed(2)),
        ratedCount: ratings.ratedCount,
        helpfulRate:
          ratings.ratedCount > 0
            ? Number(((ratings.helpfulCount / ratings.ratedCount) * 100).toFixed(1))
            : 0,
      },
      cache: cacheService.getStats(),
      categoryBreakdown: categoryBreakdown.map((item) => ({
        category: item._id || 'concept',
        count: item.count,
      })),
      dailyActivity: dailyActivity.map((day) => ({
        date: day._id,
        messages: day.messages,
      })),
      recentUsers,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnalyticsOverview,
};
