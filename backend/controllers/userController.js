async function getPreferences(req, res) {
  return res.json({ preferences: req.user.preferences });
}

async function updatePreferences(req, res, next) {
  try {
    const allowedFields = ['chatbotName', 'theme', 'defaultCategory', 'difficultyLevel', 'learningStyle'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        req.user.preferences[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    await req.user.save();
    return res.json({
      user: req.user.toSafeJSON(),
      preferences: req.user.preferences,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPreferences,
  updatePreferences,
};
