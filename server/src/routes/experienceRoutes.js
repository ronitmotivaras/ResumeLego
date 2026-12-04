import { Router } from 'express';
import { z } from 'zod';
import {
  getExperiences,
  createExperience,
  updateExperience,
  deleteExperience,
} from '../controllers/experienceController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const experienceSchema = z.object({
  company: z.string().min(1, 'Company is required').trim(),
  role: z.string().min(1, 'Role is required').trim(),
  location: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
  current: z.boolean().optional().default(false),
  bullets: z.array(z.string().trim()).optional().default([]),
});

router.use(protect);
router.get('/', getExperiences);
router.post('/', validate(experienceSchema), createExperience);
router.put('/:id', validate(experienceSchema), updateExperience);
router.delete('/:id', deleteExperience);

export default router;
