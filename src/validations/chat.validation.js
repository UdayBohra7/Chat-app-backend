const Joi = require('joi');
const { objectId } = require('./custom.validation');

const createConversation = {
  body: Joi.object().keys({
    isGroup: Joi.boolean().default(false),
    name: Joi.string().trim(),
    receiverId: Joi.string().custom(objectId),
    participants: Joi.array().items(Joi.string().custom(objectId)),
  }),
};

const getMessages = {
  params: Joi.object().keys({
    conversationId: Joi.string().custom(objectId).required(),
  }),
  query: Joi.object().keys({
    limit: Joi.number().integer().min(1).default(10),
    page: Joi.number().integer().min(1).default(1),
  }),
};

const sendMessage = {
  params: Joi.object().keys({
    conversationId: Joi.string().custom(objectId).required(),
  }),
  body: Joi.object().keys({
    content: Joi.string().required().trim(),
  }),
};

const markRead = {
  params: Joi.object().keys({
    conversationId: Joi.string().custom(objectId).required(),
  }),
};

module.exports = {
  createConversation,
  getMessages,
  sendMessage,
  markRead,
};
