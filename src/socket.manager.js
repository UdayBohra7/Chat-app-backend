const socketio = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('./config/config');
const { User, Conversation } = require('./models');
const { chatService } = require('./services');
const logger = require('./config/logger');

let io;
const onlineUsers = new Map();

const init = (server) => {
  io = socketio(server, {
    cors: {
      origin: '*',
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      let actualToken = token;
      if (token.startsWith('Bearer ')) {
        actualToken = token.split(' ')[1];
      }

      const payload = jwt.verify(actualToken, config.jwt.secret);
      const user = await User.findById(payload.sub);
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id.toString();
    socket.join(userId);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
      io.emit('user_online', { userId });
    }
    onlineUsers.get(userId).add(socket.id);

    socket.on('disconnect', () => {
      if (onlineUsers.has(userId)) {
        const sockets = onlineUsers.get(userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          io.emit('user_offline', { userId });
        }
      }
    });

    socket.on('send_message', async (data) => {
      try {
        const { conversationId, content } = data;
        const message = await chatService.sendMessage(socket.user.id, conversationId, content);

        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.participants.forEach((participantId) => {
            io.to(participantId.toString()).emit('receive_message', message);
          });
        }
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('mark_read', async (data) => {
      try {
        const { conversationId } = data;
        await chatService.markConversationAsRead(socket.user.id, conversationId);

        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.participants.forEach((participantId) => {
            if (participantId.toString() !== userId) {
              io.to(participantId.toString()).emit('message_read', {
                conversationId,
                userId: socket.user.id,
              });
            }
          });
        }
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });
  });

  return io;
};

const getIo = () => {
  return io;
};

module.exports = {
  init,
  getIo,
  onlineUsers,
};
