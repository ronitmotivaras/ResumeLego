import { Router } from 'express';
import {
  getLibrarySummary,
  getItemUsage,
} from '../controllers/libraryController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/summary', getLibrarySummary);
router.get('/:collectionKey/items/:itemId/usage', getItemUsage);

export default router;
