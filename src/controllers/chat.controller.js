const catchAsync = require('../utils/catchAsync');
const { chatService } = require('../services');
const socketManager = require('../socket.manager');
const { Conversation } = require('../models');

const createConversation = catchAsync(async (req, res) => {
  const conversation = await chatService.createConversation(req.user.id, req.body);
  res.status(201).json({
    code: 201,
    message: 'Conversation created successfully',
    data: conversation,
  });
});

const getConversations = catchAsync(async (req, res) => {
  const conversations = await chatService.getConversations(req.user.id);
  res.status(200).json({
    code: 200,
    message: 'Conversations retrieved successfully',
    data: conversations,
  });
});

const sendMessage = catchAsync(async (req, res) => {
  const message = await chatService.sendMessage(
    req.user.id,
    req.params.conversationId,
    req.body.content
  );

  const io = socketManager.getIo();
  if (io) {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (conversation) {
      conversation.participants.forEach((participantId) => {
        io.to(participantId.toString()).emit('receive_message', message);
      });
    }
  }

  res.status(201).json({
    code: 201,
    message: 'Message sent successfully',
    data: message,
  });
});

const getMessages = catchAsync(async (req, res) => {
  const options = {
    limit: req.query.limit,
    page: req.query.page,
  };
  const result = await chatService.getMessages(req.params.conversationId, options);
  res.status(200).json({
    code: 200,
    message: 'Messages retrieved successfully',
    data: result,
  });
});

const markRead = catchAsync(async (req, res) => {
  await chatService.markConversationAsRead(req.user.id, req.params.conversationId);

  const io = socketManager.getIo();
  if (io) {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (conversation) {
      conversation.participants.forEach((participantId) => {
        if (participantId.toString() !== req.user.id.toString()) {
          io.to(participantId.toString()).emit('message_read', {
            conversationId: req.params.conversationId,
            userId: req.user.id,
          });
        }
      });
    }
  }

  res.status(200).json({
    code: 200,
    message: 'Conversation marked as read successfully',
    data: null,
  });
});

module.exports = {
  createConversation,
  getConversations,
  sendMessage,
  getMessages,
  markRead,
};
