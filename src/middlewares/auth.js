const jwt = require('jsonwebtoken');
const config = require('../config/config');
const { userService } = require('../services');
const ApiError = require('../utils/ApiError');
const { tokenTypes } = require('../config/tokens');

const auth = (...requiredRoles) => async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Please authenticate');
    }

    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, config.jwt.secret);
    } catch (e) {
      throw new ApiError(401, 'Please authenticate');
    }

    if (payload.type !== tokenTypes.ACCESS) {
      throw new ApiError(401, 'Please authenticate');
    }

    const user = await userService.getUserById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'Please authenticate');
    }

    req.user = user;

    if (requiredRoles.length && !requiredRoles.includes(user.role)) {
      throw new ApiError(403, 'Forbidden');
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = auth;
