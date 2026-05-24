const { Conversation, Message, User } = require('../models');
const ApiError = require('../utils/ApiError');

const createConversation = async (userId, body) => {
  const { isGroup, name, receiverId, participants } = body;

  if (isGroup) {
    if (!name) {
      throw new ApiError(400, 'Group name is required');
    }
    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      throw new ApiError(400, 'Participants are required for group chat');
    }

    const uniqueParticipants = Array.from(new Set([...participants, userId.toString()]));

    for (const participantId of uniqueParticipants) {
      const exists = await User.findById(participantId);
      if (!exists) {
        throw new ApiError(404, `User not found: ${participantId}`);
      }
    }

    const conversation = await Conversation.create({
      isGroup: true,
      name,
      participants: uniqueParticipants,
      creator: userId,
    });

    return conversation;
  } else {
    if (!receiverId) {
      throw new ApiError(400, 'Receiver ID is required');
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      throw new ApiError(404, 'Receiver user not found');
    }

    if (userId.toString() === receiverId.toString()) {
      throw new ApiError(400, 'Cannot create one-to-one conversation with yourself');
    }

    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [userId, receiverId], $size: 2 },
    });

    if (conversation) {
      return conversation;
    }

    conversation = await Conversation.create({
      isGroup: false,
      participants: [userId, receiverId],
    });

    return conversation;
  }
};

const getConversations = async (userId) => {
  const conversations = await Conversation.find({ participants: userId })
    .populate('participants', 'name email')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name email' },
    })
    .sort({ updatedAt: -1 });

  const results = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: userId },
        readBy: { $ne: userId },
      });
      return {
        ...conv.toJSON(),
        unreadCount,
      };
    })
  );

  return results;
};

const sendMessage = async (senderId, conversationId, content) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: senderId,
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found or access denied');
  }

  const message = await Message.create({
    conversation: conversationId,
    sender: senderId,
    content,
    readBy: [senderId],
  });

  conversation.lastMessage = message._id;
  await conversation.save();

  await message.populate('sender', 'name email');

  return message;
};

const getMessages = async (conversationId, options) => {
  const limit = options.limit ? parseInt(options.limit, 10) : 10;
  const page = options.page ? parseInt(options.page, 10) : 1;
  const skip = (page - 1) * limit;

  const totalResults = await Message.countDocuments({ conversation: conversationId });
  const totalPages = Math.ceil(totalResults / limit);

  const messages = await Message.find({ conversation: conversationId })
    .populate('sender', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return {
    results: messages,
    page,
    limit,
    totalPages,
    totalResults,
  };
};

const markConversationAsRead = async (userId, conversationId) => {
  await Message.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: userId },
      readBy: { $ne: userId },
    },
    {
      $addToSet: { readBy: userId },
    }
  );
};

module.exports = {
  createConversation,
  getConversations,
  sendMessage,
  getMessages,
  markConversationAsRead,
};
