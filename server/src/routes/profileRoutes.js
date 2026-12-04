import { Router } from 'express';
import { z } from 'zod';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const profileSchema = z.object({
  fullName: z.string().trim().optional(),
  headline: z.string().trim().optional(),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  location: z.string().trim().optional(),
  linkedin: z.string().trim().optional(),
  github: z.string().trim().optional(),
  portfolio: z.string().trim().optional(),
  summary: z.string().trim().optional(),
  customFields: z
    .array(
      z.object({
        label: z.string().trim(),
        value: z.string().trim(),
      })
    )
    .optional(),
});

router.use(protect);
router.get('/', getProfile);
router.put('/', validate(profileSchema), updateProfile);

export default router;
