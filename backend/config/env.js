
try {
  const dotenv = require('dotenv');
  dotenv.config();
} catch (err) {
  if (err.code !== 'MODULE_NOT_FOUND') throw err;
}

const clean = (value) =>
  typeof value === 'string' ? value.trim() : '';

const env = {
  port: Number(process.env.PORT) || 5000,

  nodeEnv: clean(process.env.NODE_ENV) || 'development',

  mongoUri:
    clean(process.env.MONGO_URI) ||
    'mongodb://127.0.0.1:27017/edumentor_chatbot',

  jwtSecret:
    clean(process.env.JWT_SECRET) ||
    'dev_only_change_this_jwt_secret_in_production',

  jwtExpiresIn: clean(process.env.JWT_EXPIRES_IN) || '7d',

  clientUrl:
    clean(process.env.CLIENT_URL) ||
    'http://localhost:3000',

  // Google Gemini
  geminiApiKey: clean(process.env.GEMINI_API_KEY),

  geminiModel:
    clean(process.env.GEMINI_MODEL) ||
    'gemini-3.8-flash',

  // OpenAI-compatible providers
  openAiApiKey: clean(process.env.OPENAI_API_KEY),

  openAiBaseUrl: clean(process.env.OPENAI_BASE_URL),

  openAiModel:
    clean(process.env.OPENAI_MODEL) ||
    'gpt-4o-mini',

  // Free AI fallback
  freeAiEnabled:
    clean(process.env.FREE_AI_ENABLED).toLowerCase() !== 'false',

  // Cache
  cacheTtlSeconds:
    Number(process.env.CACHE_TTL_SECONDS) || 300,

  // Rate limiting
  rateLimitWindowMs:
    Number(process.env.RATE_LIMIT_WINDOW_MS) ||
    15 * 60 * 1000,

  rateLimitMax:
    Number(process.env.RATE_LIMIT_MAX) || 100,

  aiRateLimitMax:
    Number(process.env.AI_RATE_LIMIT_MAX) || 30,
};

module.exports = env;
