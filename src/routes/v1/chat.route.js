const express = require('express');
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const { chatValidation } = require('../../validations');
const { chatController } = require('../../controllers');

const router = express.Router();

router.use(auth());

router
  .route('/')
  .post(validate(chatValidation.createConversation), chatController.createConversation)
  .get(chatController.getConversations);

router
  .route('/:conversationId/messages')
  .post(validate(chatValidation.sendMessage), chatController.sendMessage)
  .get(validate(chatValidation.getMessages), chatController.getMessages);

router
  .route('/:conversationId/read')
  .post(validate(chatValidation.markRead), chatController.markRead);

module.exports = router;
