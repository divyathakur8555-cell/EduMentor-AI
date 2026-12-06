const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AnalyticsEvent = require('../models/AnalyticsEvent');

function signToken(user) {
  return jwt.sign({ userId: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password, chatbotName } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // First registered user is promoted to admin so analytics can be evaluated immediately.
    const totalUsers = await User.countDocuments();
    const role = totalUsers === 0 ? 'admin' : 'student';

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      preferences: {
        chatbotName: chatbotName?.trim() || 'EduMentor AI',
      },
    });

    await AnalyticsEvent.create({
      userId: user._id,
      eventType: 'user_signup',
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    user.lastActiveAt = new Date();
    await user.save();

    await AnalyticsEvent.create({
      userId: user._id,
      eventType: 'user_login',
    });

    const token = signToken(user);
    return res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res) {
  return res.json({ user: req.user.toSafeJSON() });
}

module.exports = {
  register,
  login,
  getCurrentUser,
};
