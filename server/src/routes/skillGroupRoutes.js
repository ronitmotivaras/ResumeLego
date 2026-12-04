import { Router } from 'express';
import { z } from 'zod';
import {
  getSkillGroups,
  createSkillGroup,
  updateSkillGroup,
  deleteSkillGroup,
} from '../controllers/skillGroupController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const skillGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required').trim(),
  skillIds: z.array(z.string()).optional().default([]),
});

router.use(protect);
router.get('/', getSkillGroups);
router.post('/', validate(skillGroupSchema), createSkillGroup);
router.put('/:id', validate(skillGroupSchema), updateSkillGroup);
router.delete('/:id', deleteSkillGroup);

export default router;
