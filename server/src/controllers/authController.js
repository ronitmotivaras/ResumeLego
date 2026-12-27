import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createStartersForNewUser } from '../utils/starterCollections.js';

function setTokenCookie(res, userId) {
  const token = jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie('token', token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(400).json({ message: 'Email already in use' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  await createStartersForNewUser(user._id);

  setTokenCookie(res, user._id);
  res.status(201).json({
    user: { id: user._id, name: user.name, email: user.email },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!user.passwordHash) {
    return res.status(401).json({ message: 'Please sign in with Google' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  setTokenCookie(res, user._id);
  res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      hasPassword: Boolean(user.passwordHash),
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.json({ message: 'Logged out' });
});

export const getMe = asyncHandler(async (req, res) => {
  const hasPassword = Boolean(
    await User.exists({ _id: req.user._id, passwordHash: { $exists: true, $ne: null } })
  );
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      hasPassword,
    },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  const existing = await User.findOne({
    email: email.toLowerCase(),
    _id: { $ne: req.user._id },
  });
  if (existing) {
    return res.status(400).json({
      message: 'This email is already in use',
      errors: { email: 'This email is already in use' },
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, email } },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  res.json({
    user: { id: user._id, name: user.name, email: user.email },
  });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const hadPassword = Boolean(user.passwordHash);
  if (hadPassword) {
    if (!currentPassword) {
      return res.status(400).json({
        message: 'Current password is required',
        errors: { currentPassword: 'Current password is required' },
      });
    }
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        message: 'Current password is incorrect',
        errors: { currentPassword: 'Current password is incorrect' },
      });
    }
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({
    message: hadPassword ? 'Password updated successfully' : 'Password set successfully',
  });
});

const googleClient = new OAuth2Client(env.googleClientId);

export const googleAuth = asyncHandler(async (req, res) => {
  if (!env.googleClientId) {
    return res.status(500).json({ message: 'Google OAuth is not configured on the server' });
  }

  const { credential } = req.body;
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: 'Invalid Google token' });
  }

  const { sub: googleId, email, name } = payload || {};
  if (!email) {
    return res.status(400).json({ message: 'Google account has no email' });
  }

  let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] });
  if (!user) {
    user = await User.create({
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      googleId,
    });
    await createStartersForNewUser(user._id);
  } else if (!user.googleId) {
    user.googleId = googleId;
    await user.save();
  }

  setTokenCookie(res, user._id);
  res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      hasPassword: Boolean(user.passwordHash),
    },
  });
});
