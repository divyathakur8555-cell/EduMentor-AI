const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please slow down and try again shortly.' },
});

const aiChatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window for AI generation endpoints
  max: env.aiRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI study rate limit reached. Please wait a minute before sending more prompts.' },
});

module.exports = {
  apiLimiter,
  aiChatLimiter,
};
