import { Router } from 'express';
import { z } from 'zod';
import {
  signup,
  login,
  logout,
  getMe,
  updateMe,
  updatePassword,
  googleAuth,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { verifyPasswordRateLimit } from '../middleware/rateLimit.js';
import { passwordSchema } from '../utils/passwordValidator.js';

const router = Router();

const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').trim(),
  email: z.string().email('Valid email is required').trim(),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required').trim(),
  password: z.string().min(1, 'Password is required'),
});

const updateMeSchema = z.object({
  name: z.string().min(1, 'Name is required').trim(),
  email: z.string().email('Valid email is required').trim(),
});

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

const googleAuthSchema = z.object({
  credential: z.string().min(1, 'Google credential is required'),
});

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/me', protect, validate(updateMeSchema), updateMe);
router.put(
  '/password',
  protect,
  verifyPasswordRateLimit,
  validate(updatePasswordSchema),
  updatePassword
);

export default router;
