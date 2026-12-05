import { Router } from 'express';
import { z } from 'zod';
import {
  getCollections,
  getMissingStarters,
  createCollection,
  updateCollection,
  deleteCollection,
  bulkDeleteCollections,
  getCollectionItems,
  createCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
} from '../controllers/collectionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const createSchema = z.union([
  z.object({
    starterKey: z.string().min(1),
  }),
  z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(40, 'Name must be at most 40 characters'),
    style: z.enum(['entries', 'simple']).optional(),
  }),
]);

const renameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name must be at most 40 characters'),
});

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

const itemSchema = z.object({
  title: z.string().trim().optional().default(''),
  subtitle: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  endDate: z.string().trim().optional().default(''),
  link: optionalWebLink,
  bullets: z.array(z.string().trim()).optional().default([]),
  text: z.string().trim().optional().default(''),
  date: z.string().trim().optional().default(''),
});

router.use(protect);
router.get('/', getCollections);
router.get('/starters', getMissingStarters);
router.post('/', validate(createSchema), createCollection);
router.delete('/', bulkDeleteCollections);
router.put('/:id', validate(renameSchema), updateCollection);
router.delete('/:id', deleteCollection);

router.get('/:id/items', getCollectionItems);
router.post('/:id/items', validate(itemSchema), createCollectionItem);
router.put('/:id/items/:itemId', validate(itemSchema), updateCollectionItem);
router.delete('/:id/items/:itemId', deleteCollectionItem);

export default router;
