import { Router } from 'express';
import { z } from 'zod';
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const projectSchema = z.object({
  title: z.string().min(1, 'Project title is required').trim(),
  description: z.string().trim().optional().default(''),
  bullets: z.array(z.string().trim()).optional().default([]),
  techStack: z.array(z.string().trim()).optional().default([]),
  liveLink: z.string().trim().optional().default(''),
  githubLink: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
});

router.use(protect);
router.get('/', getProjects);
router.post('/', validate(projectSchema), createProject);
router.put('/:id', validate(projectSchema), updateProject);
router.delete('/:id', deleteProject);

export default router;
