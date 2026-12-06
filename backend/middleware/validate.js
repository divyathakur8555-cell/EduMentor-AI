const ALLOWED_CATEGORIES = ['concept', 'problem_solver', 'quiz', 'exam_prep', 'coding', 'casual'];
const ALLOWED_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const ALLOWED_LEARNING_STYLES = ['step_by_step', 'visual', 'concise', 'socratic'];

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validateRegister(req, res, next) {
  const { name, email, password } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters long.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }
  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  if (!isValidEmail(email) || !password || typeof password !== 'string') {
    return res.status(400).json({ error: 'Valid email and password are required.' });
  }
  next();
}

function validateChatMessage(req, res, next) {
  const { content, category } = req.body || {};
  if (!content || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Message content cannot be empty.' });
  }
  if (content.trim().length > 4000) {
    return res.status(400).json({ error: 'Message exceeds maximum length of 4000 characters.' });
  }
  if (category && !ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid tutor category selected.' });
  }
  next();
}

function validateRating(req, res, next) {
  const { score, helpful, feedback } = req.body || {};
  if (score !== undefined && (typeof score !== 'number' || score < 1 || score > 5)) {
    return res.status(400).json({ error: 'Rating score must be a number between 1 and 5.' });
  }
  if (helpful !== undefined && typeof helpful !== 'boolean') {
    return res.status(400).json({ error: 'Helpful flag must be a boolean.' });
  }
  if (feedback !== undefined && (typeof feedback !== 'string' || feedback.length > 500)) {
    return res.status(400).json({ error: 'Feedback must be a string up to 500 characters.' });
  }
  if (score === undefined && helpful === undefined) {
    return res.status(400).json({ error: 'Provide either a rating score or helpful flag.' });
  }
  next();
}

function validatePreferences(req, res, next) {
  const { chatbotName, theme, defaultCategory, difficultyLevel, learningStyle } = req.body || {};
  if (chatbotName !== undefined && (typeof chatbotName !== 'string' || chatbotName.trim().length < 2 || chatbotName.trim().length > 40)) {
    return res.status(400).json({ error: 'Tutor name must be between 2 and 40 characters.' });
  }
  if (theme !== undefined && !['light', 'dark'].includes(theme)) {
    return res.status(400).json({ error: 'Theme must be light or dark.' });
  }
  if (defaultCategory !== undefined && !ALLOWED_CATEGORIES.includes(defaultCategory)) {
    return res.status(400).json({ error: 'Invalid default category.' });
  }
  if (difficultyLevel !== undefined && !ALLOWED_DIFFICULTIES.includes(difficultyLevel)) {
    return res.status(400).json({ error: 'Invalid difficulty level.' });
  }
  if (learningStyle !== undefined && !ALLOWED_LEARNING_STYLES.includes(learningStyle)) {
    return res.status(400).json({ error: 'Invalid learning style.' });
  }
  next();
}

module.exports = {
  ALLOWED_CATEGORIES,
  ALLOWED_DIFFICULTIES,
  ALLOWED_LEARNING_STYLES,
  validateRegister,
  validateLogin,
  validateChatMessage,
  validateRating,
  validatePreferences,
};
