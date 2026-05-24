const mongoose = require('mongoose');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');

const statusMessages = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  500: 'Internal Server Error',
};

const errorConverter = (err, req, res, next) => {
  let error = err;
  if (!(error instanceof ApiError)) {
    const statusCode =
      error.statusCode || error instanceof mongoose.Error ? 400 : 500;
    const message = error.message || statusMessages[statusCode];
    error = new ApiError(statusCode, message, false, err.stack);
  }
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let { statusCode, message } = err;

  res.locals.errorMessage = err.message;

  const response = {
    code: statusCode,
    message,
    data: null,
    stack: err.stack,
  };

  logger.error(err);

  res.status(statusCode).json(response);
};

module.exports = {
  errorConverter,
  errorHandler,
};
