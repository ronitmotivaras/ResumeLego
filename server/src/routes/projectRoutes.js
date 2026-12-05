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

const optionalWebLink = z
  .string()
  .trim()
  .max(300, 'Enter a valid link')
  .transform((val) => {
    if (!val) return '';
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) return val;
    return `https://${val}`;
  })
  .refine(
    (val) => {
      if (!val) return true;
      if (/\s/.test(val)) return false;
      if (!/^https?:\/\//i.test(val)) return false;
      const withoutProto = val.replace(/^https?:\/\//i, '');
      return (
        withoutProto.includes('.') &&
        !withoutProto.startsWith('.') &&
        !withoutProto.endsWith('.')
      );
    },
    { message: 'Enter a valid link' }
  )
  .optional()
  .default('');

const projectSchema = z.object({
  title: z.string().min(1, 'Project title is required').trim(),
  description: z.string().trim().optional().default(''),
  bullets: z.array(z.string().trim()).optional().default([]),
  techStack: z.array(z.string().trim()).optional().default([]),
  liveLink: optionalWebLink,
  githubLink: optionalWebLink,
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
});

router.use(protect);
router.get('/', getProjects);
router.post('/', validate(projectSchema), createProject);
router.put('/:id', validate(projectSchema), updateProject);
router.delete('/:id', deleteProject);

export default router;
