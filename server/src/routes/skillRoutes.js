import { Router } from 'express';
import { z } from 'zod';
import {
  getSkills,
  createSkill,
  updateSkill,
  deleteSkill,
} from '../controllers/skillController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const skillSchema = z.object({
  name: z.string().min(1, 'Skill name is required').trim(),
  category: z.string().trim().optional(),
});

router.use(protect);
router.get('/', getSkills);
router.post('/', validate(skillSchema), createSkill);
router.put('/:id', validate(skillSchema), updateSkill);
router.delete('/:id', deleteSkill);

export default router;
