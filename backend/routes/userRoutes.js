const express = require('express');
const authenticate = require('../middleware/auth');
const { validatePreferences } = require('../middleware/validate');
const { getPreferences, updatePreferences } = require('../controllers/userController');

const router = express.Router();

router.use(authenticate);

router.get('/preferences', getPreferences);
router.put('/preferences', validatePreferences, updatePreferences);

module.exports = router;
