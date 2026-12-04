import { Router } from 'express';
import { z } from 'zod';
import {
  getEducations,
  createEducation,
  updateEducation,
  deleteEducation,
} from '../controllers/educationController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const educationSchema = z.object({
  institution: z.string().min(1, 'Institution is required').trim(),
  degree: z.string().min(1, 'Degree is required').trim(),
  field: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
  grade: z.string().trim().optional().default(''),
});

router.use(protect);
router.get('/', getEducations);
router.post('/', validate(educationSchema), createEducation);
router.put('/:id', validate(educationSchema), updateEducation);
router.delete('/:id', deleteEducation);

export default router;
