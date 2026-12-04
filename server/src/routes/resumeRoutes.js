import { Router } from 'express';
import {
  getResumes,
  getTrashResumes,
  createResume,
  getResume,
  getResumeFull,
  updateResume,
  deleteResume,
  restoreResume,
  permanentDeleteResume,
  emptyTrash,
  duplicateResume,
  exportResumePdf,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', getResumes);
router.get('/trash', getTrashResumes);
router.delete('/trash/empty', emptyTrash);
router.post('/', createResume);
router.get('/:id', getResume);
router.get('/:id/full', getResumeFull);
router.put('/:id', updateResume);
router.delete('/:id', deleteResume);
router.patch('/:id/restore', restoreResume);
router.delete('/:id/permanent', permanentDeleteResume);
router.post('/:id/duplicate', duplicateResume);
router.post('/:id/pdf', exportResumePdf);

export default router;
