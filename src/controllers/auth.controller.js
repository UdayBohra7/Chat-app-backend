const catchAsync = require('../utils/catchAsync');
const { authService, userService, tokenService, emailService } = require('../services');
const logger = require('../config/logger');

const register = catchAsync(async (req, res) => {
  const user = await userService.createUser(req.body);
  const tokens = await tokenService.generateAuthTokens(user);
  res.status(201).json({
    code: 201,
    message: 'Registered successfully',
    data: { user, tokens },
  });
});

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const user = await authService.loginUserWithEmailAndPassword(email, password);
  const tokens = await tokenService.generateAuthTokens(user);
  res.status(200).json({
    code: 200,
    message: 'Logged in successfully',
    data: { user, tokens },
  });
});

const logout = catchAsync(async (req, res) => {
  await authService.logout(req.body.refreshToken);
  res.status(200).json({
    code: 200,
    message: 'Logged out successfully',
    data: null,
  });
});

const refreshTokens = catchAsync(async (req, res) => {
  const tokens = await authService.refreshAuth(req.body.refreshToken);
  res.status(200).json({
    code: 200,
    message: 'Tokens refreshed successfully',
    data: { ...tokens },
  });
});

const forgotPassword = catchAsync(async (req, res) => {
  const otp = await tokenService.generateResetPasswordToken(req.body.email);
  await emailService.sendResetPasswordEmail(req.body.email, otp);
  res.status(200).json({
    code: 200,
    message: 'Reset password OTP sent successfully',
    data: null,
  });
});

const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body.email, req.body.otp, req.body.password);
  res.status(200).json({
    code: 200,
    message: 'Password reset successfully',
    data: null,
  });
});

const sendVerificationEmail = catchAsync(async (req, res) => {
  const verifyEmailOtp = await tokenService.generateVerifyEmailToken(req.user);
  await emailService.sendVerificationEmail(req.user.email, verifyEmailOtp);
  res.status(200).json({
    code: 200,
    message: 'Verification OTP sent successfully',
    data: null,
  });
});

const verifyEmail = catchAsync(async (req, res) => {
  await authService.verifyEmail(req.body.email, req.body.otp);
  res.status(200).json({
    code: 200,
    message: 'Email verified successfully',
    data: null,
  });
});

const authMe = catchAsync(async (req, res) => {
  const user = await authService.authUser(req.user.id);
  res.status(200).json({
    code: 200,
    message: 'User profile retrieved successfully',
    data: user,
  });
});

module.exports = {
  register,
  login,
  logout,
  refreshTokens,
  forgotPassword,
  resetPassword,
  sendVerificationEmail,
  verifyEmail,
  authMe
};
