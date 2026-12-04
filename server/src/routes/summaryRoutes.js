import { Router } from 'express';
import { z } from 'zod';
import {
  getSummaries,
  createSummary,
  updateSummary,
  deleteSummary,
} from '../controllers/summaryController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const summarySchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Label is required')
    .max(60, 'Label must be at most 60 characters'),
  text: z
    .string()
    .trim()
    .min(1, 'Summary text is required')
    .max(600, 'Summary must be at most 600 characters'),
});

router.use(protect);
router.get('/', getSummaries);
router.post('/', validate(summarySchema), createSummary);
router.put('/:id', validate(summarySchema), updateSummary);
router.delete('/:id', deleteSummary);

export default router;
