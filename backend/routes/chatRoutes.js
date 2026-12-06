const express = require('express');
const authenticate = require('../middleware/auth');
const { aiChatLimiter } = require('../middleware/rateLimiter');
const { validateChatMessage, validateRating } = require('../middleware/validate');
const {
  getConversations,
  createConversation,
  getConversationMessages,
  deleteConversation,
  sendMessage,
  rateMessage,
} = require('../controllers/chatController');

const router = express.Router();

router.use(authenticate);

router.get('/conversations', getConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:id/messages', getConversationMessages);
router.delete('/conversations/:id', deleteConversation);
router.post('/message', aiChatLimiter, validateChatMessage, sendMessage);
router.post('/messages/:messageId/rate', validateRating, rateMessage);

module.exports = router;
