try {
  const dotenv = require('dotenv');
  dotenv.config();
} catch (err) {
  if (err.code !== 'MODULE_NOT_FOUND') throw err;
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/edumentor_chatbot',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_change_this_jwt_secret_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  openAiApiKey: process.env.OPENAI_API_KEY || '',
  openAiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS) || 300,
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 100,
  aiRateLimitMax: Number(process.env.AI_RATE_LIMIT_MAX) || 30,
};

module.exports = env;
