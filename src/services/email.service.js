const nodemailer = require('nodemailer');
const config = require('../config/config');
const logger = require('../config/logger');

const transport = nodemailer.createTransport(config.email.smtp);

if (config.env !== 'test') {
  transport
    .verify()
    .then(() => logger.info('Connected to email server'))
    .catch(() => logger.warn('Unable to connect to email server. Make sure you have configured the SMTP options in .env'));
}


const sendEmail = async (to, subject, text) => {
  const msg = { from: config.email.from, to, subject, text };
  await transport.sendMail(msg);
};


const sendResetPasswordEmail = async (to, otp) => {
  const subject = 'Reset password';
  
  const text = `Dear user,
Your password reset OTP is: ${otp}. This code is valid for 10 minutes.
If you did not request any password resets, then ignore this email.`;
  await sendEmail(to, subject, text);
};


const sendVerificationEmail = async (to, otp) => {
  const subject = 'Email Verification';
  const text = `Dear user,
Your email verification OTP is: ${otp}. This code is valid for 10 minutes.
If you did not create an account, then ignore this email.`;
  await sendEmail(to, subject, text);
};

module.exports = {
  transport,
  sendEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
};
