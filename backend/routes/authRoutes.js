const express = require('express');
const authenticate = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validate');
const { register, login, getCurrentUser } = require('../controllers/authController');

const router = express.Router();

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.get('/me', authenticate, getCurrentUser);

module.exports = router;
