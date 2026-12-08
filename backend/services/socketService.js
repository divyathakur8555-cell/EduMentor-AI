const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { processChatTurn } = require('./chatService');

let ioInstance = null;

/**
 * Attaches Socket.io to the HTTP server with JWT socket authentication
 * and real-time tutoring events.
 */
function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Unauthorized socket connection'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.userId);
      if (!user) {
        return next(new Error('User not found'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid socket authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    socket.on('conversation:join', (conversationId) => {
      if (conversationId) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on('chat:send', async (payload, ack) => {
      try {
        const { conversationId, content, category, subject } = payload || {};
        if (!content || typeof content !== 'string' || !content.trim()) {
          if (typeof ack === 'function') ack({ error: 'Message content cannot be empty.' });
          return;
        }

        const result = await processChatTurn({
          user: socket.user,
          conversationId,
          content,
          category,
          subject,
          onUserMessageCreated: ({ conversation, userMessage }) => {
            socket.emit('chat:user_message', { conversation, message: userMessage });
            socket.emit('chat:typing', { conversationId: conversation._id, isTyping: true });
          },
        });

        socket.emit('chat:typing', { conversationId: result.conversation._id, isTyping: false });
        socket.emit('chat:ai_message', {
          conversation: result.conversation,
          message: result.aiMessage,
        });

        if (typeof ack === 'function') {
          ack({ ok: true, ...result });
        }
      } catch (err) {
        socket.emit('chat:typing', { isTyping: false });
        socket.emit('chat:error', { error: err.message || 'Failed to generate AI tutor response.' });
        if (typeof ack === 'function') ack({ error: err.message });
      }
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

module.exports = {
  initSocketServer,
  getIO,
};
