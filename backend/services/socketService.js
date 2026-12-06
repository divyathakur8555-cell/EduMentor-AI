
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const env = require('../config/env');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const { processChatTurn } = require('./chatService');

let ioInstance = null;

// Track conversations currently processing a message.
// Prevents simultaneous message processing in the same conversation.
const activeConversations = new Set();

/**
 * Attaches Socket.IO to the HTTP server.
 * Authenticates connections using JWT.
 */
function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Socket authentication middleware
  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Unauthorized socket connection'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);

      if (!decoded.userId) {
        return next(new Error('Invalid authentication token'));
      }

      const user = await User.findById(decoded.userId);

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;

      return next();
    } catch (err) {
      console.error('Socket authentication failed:', err.message);
      return next(new Error('Invalid socket authentication token'));
    }
  });

  // Authenticated connection
  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();

    socket.join(`user:${userId}`);

    console.log(`User connected to socket: ${userId}`);

    /**
     * Join a conversation only after checking ownership.
     */
    socket.on('conversation:join', async (conversationId, ack) => {
      try {
        if (
          !conversationId ||
          typeof conversationId !== 'string' ||
          !/^[a-f\d]{24}$/i.test(conversationId)
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Invalid conversation ID.' });
          }
          return;
        }

        const conversation = await Conversation.findOne({
          _id: conversationId,
          userId: socket.user._id,
        }).select('_id');

        if (!conversation) {
          if (typeof ack === 'function') {
            ack({ error: 'Conversation not found.' });
          }
          return;
        }

        await socket.join(`conversation:${conversationId}`);

        if (typeof ack === 'function') {
          ack({ ok: true });
        }
      } catch (err) {
        console.error('Conversation join error:', err);

        if (typeof ack === 'function') {
          ack({ error: 'Unable to join conversation.' });
        }
      }
    });

    /**
     * Leave a conversation room.
     */
    socket.on('conversation:leave', async (conversationId, ack) => {
      try {
        if (
          !conversationId ||
          typeof conversationId !== 'string' ||
          !/^[a-f\d]{24}$/i.test(conversationId)
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Invalid conversation ID.' });
          }
          return;
        }

        await socket.leave(`conversation:${conversationId}`);

        if (typeof ack === 'function') {
          ack({ ok: true });
        }
      } catch (err) {
        console.error('Conversation leave error:', err);

        if (typeof ack === 'function') {
          ack({ error: 'Unable to leave conversation.' });
        }
      }
    });

    /**
     * Handle incoming chat messages.
     */
    socket.on('chat:send', async (payload, ack) => {
      let conversationId = null;
      let processingKey = null;

      try {
        const {
          content,
          category,
          subject,
        } = payload || {};

        conversationId = payload?.conversationId || null;

        // Validate message content
        if (
          typeof content !== 'string' ||
          !content.trim()
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Message content cannot be empty.' });
          }
          return;
        }

        // Validate optional fields
        if (
          category !== undefined &&
          typeof category !== 'string'
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Invalid category.' });
          }
          return;
        }

        if (
          subject !== undefined &&
          typeof subject !== 'string'
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Invalid subject.' });
          }
          return;
        }

        if (
          conversationId !== null &&
          (
            typeof conversationId !== 'string' ||
            !/^[a-f\d]{24}$/i.test(conversationId)
          )
        ) {
          if (typeof ack === 'function') {
            ack({ error: 'Invalid conversation ID.' });
          }
          return;
        }

        // Prevent concurrent messages in the same conversation.
        // Temporary key is used when a new conversation is created.
        processingKey =
          conversationId || `new:${socket.id}`;

        if (activeConversations.has(processingKey)) {
          if (typeof ack === 'function') {
            ack({
              error: 'A message is already being processed. Please wait.',
            });
          }
          return;
        }

        activeConversations.add(processingKey);

        const result = await processChatTurn({
          user: socket.user,
          conversationId,
          content: content.trim(),
          category,
          subject,

          onUserMessageCreated: ({
            conversation,
            userMessage,
          }) => {
            // Store the actual conversation ID for cleanup.
            conversationId = conversation._id.toString();

            socket.emit('chat:user_message', {
              conversation,
              message: userMessage,
            });

            socket.emit('chat:typing', {
              conversationId,
              isTyping: true,
            });
          },
        });

        // Notify the client that AI generation is complete.
        socket.emit('chat:typing', {
          conversationId: result.conversation._id.toString(),
          isTyping: false,
        });

        socket.emit('chat:ai_message', {
          conversation: result.conversation,
          message: result.aiMessage,
        });

        if (typeof ack === 'function') {
          ack({
            ok: true,
            ...result,
          });
        }
      } catch (err) {
        console.error('Socket chat processing error:', err);

        socket.emit('chat:typing', {
          conversationId,
          isTyping: false,
        });

        const safeMessage =
          'Unable to process your message right now. Please try again.';

        socket.emit('chat:error', {
          error: safeMessage,
        });

        if (typeof ack === 'function') {
          ack({ error: safeMessage });
        }
      } finally {
        if (processingKey) {
          activeConversations.delete(processingKey);

          // Also clean up the actual conversation ID if it changed.
          if (conversationId) {
            activeConversations.delete(conversationId);
          }
        }
      }
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(
        `User disconnected: ${userId}. Reason: ${reason}`
      );
    });
  });

  return ioInstance;
}

/**
 * Returns the initialized Socket.IO instance.
 */
function getIO() {
  return ioInstance;
}

module.exports = {
  initSocketServer,
  getIO,
};
