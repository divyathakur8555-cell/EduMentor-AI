const express = require('express');
const authenticate = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const { getAnalyticsOverview } = require('../controllers/adminController');

const router = express.Router();

router.get('/analytics', authenticate, requireAdmin, getAnalyticsOverview);

module.exports = router;
