
const bcrypt = require('bcrypt');
const User = require('../models/User');
const createHttpError = require('../utils/httpError');
const { toUserDTO } = require('../services/authService');

const SALT_ROUNDS = 12;

function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

async function updateMe(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string'
      ? req.body.name.trim()
      : '';

    if (!name || name.length > 100) {
      throw createHttpError(
        400,
        'VALIDATION_ERROR',
        'Name must be between 1 and 100 characters.'
      );
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      throw createHttpError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    user.name = name;
    await user.save();

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: toUserDTO(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      Buffer.byteLength(newPassword, 'utf8') < 8 ||
      Buffer.byteLength(newPassword, 'utf8') > 72
    ) {
      throw createHttpError(
        400,
        'VALIDATION_ERROR',
        'Enter your current password and a new password between 8 and 72 UTF-8 bytes.'
      );
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      throw createHttpError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      throw createHttpError(
        400,
        'CURRENT_PASSWORD_INCORRECT',
        'Your current password is incorrect.'
      );
    }

    user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await user.save();

    return res.status(200).json({
      message: 'Password changed successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  updateMe,
  changePassword,
};
