import Collection from '../models/Collection.js';
import CollectionItem from '../models/CollectionItem.js';
import Skill from '../models/Skill.js';
import SkillGroup from '../models/SkillGroup.js';
import Project from '../models/Project.js';
import Experience from '../models/Experience.js';
import Education from '../models/Education.js';
import Summary from '../models/Summary.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { STARTER_COLLECTIONS } from '../utils/starterCollections.js';

function toSlug(name) {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'collection'
  );
}

async function ensureUniqueName(userId, name, excludeId = null) {
  const existing = await Collection.find({ userId }).lean();
  const duplicate = existing.find(
    (c) =>
      c.name.toLowerCase() === name.toLowerCase() &&
      String(c._id) !== String(excludeId)
  );
  if (duplicate) {
    return 'A collection with this name already exists';
  }
  return null;
}

async function deleteCollectionData(userId, col) {
  if (col.templateType === 'skills') {
    await Promise.all([
      Skill.deleteMany({ userId }),
      SkillGroup.deleteMany({ userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { $or: [{ collectionId: col._id }, { type: 'skills' }] } } }
      ),
    ]);
  } else if (col.templateType === 'projects') {
    await Promise.all([
      Project.deleteMany({ userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { $or: [{ collectionId: col._id }, { type: 'projects' }] } } }
      ),
    ]);
  } else if (col.templateType === 'experience') {
    await Promise.all([
      Experience.deleteMany({ userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { $or: [{ collectionId: col._id }, { type: 'experience' }] } } }
      ),
    ]);
  } else if (col.templateType === 'education') {
    await Promise.all([
      Education.deleteMany({ userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { $or: [{ collectionId: col._id }, { type: 'education' }] } } }
      ),
    ]);
  } else if (col.templateType === 'summary') {
    await Promise.all([
      Summary.deleteMany({ userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { $or: [{ collectionId: col._id }, { type: 'summary' }] } } }
      ),
    ]);
  } else {
    await Promise.all([
      CollectionItem.deleteMany({ collectionId: col._id, userId }),
      Resume.updateMany(
        { userId },
        { $pull: { sections: { collectionId: col._id } } }
      ),
    ]);
  }
}

export const getCollections = asyncHandler(async (req, res) => {
  const collections = await Collection.find({ userId: req.user._id })
    .sort({ order: 1, createdAt: 1 })
    .lean();
  res.json(collections);
});

export const getMissingStarters = asyncHandler(async (req, res) => {
  const existing = await Collection.find({ userId: req.user._id }).lean();
  const existingTypes = new Set(existing.map((c) => c.templateType));
  const existingSlugs = new Set(existing.map((c) => c.slug));

  const missing = STARTER_COLLECTIONS.filter((s) => {
    if (['skills', 'projects', 'experience', 'education', 'summary'].includes(s.templateType)) {
      return !existingTypes.has(s.templateType);
    }
    return !existingSlugs.has(s.slug);
  });

  res.json(missing);
});

export const createCollection = asyncHandler(async (req, res) => {
  const { starterKey, name, style } = req.body;

  if (starterKey) {
    const starter = STARTER_COLLECTIONS.find((s) => s.key === starterKey);
    if (!starter) {
      return res.status(400).json({ message: 'Invalid starter key' });
    }
    const nameErr = await ensureUniqueName(req.user._id, starter.name);
    if (nameErr) {
      return res.status(400).json({ message: nameErr });
    }
    const col = await Collection.create({
      userId: req.user._id,
      name: starter.name,
      slug: starter.slug,
      templateType: starter.templateType,
      isStarter: true,
      order: starter.order,
    });
    return res.status(201).json(col);
  }

  const nameErr = await ensureUniqueName(req.user._id, name);
  if (nameErr) {
    return res.status(400).json({ message: nameErr, errors: { name: nameErr } });
  }

  let slug = toSlug(name);
  const slugExists = await Collection.findOne({ userId: req.user._id, slug });
  if (slugExists) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const col = await Collection.create({
    userId: req.user._id,
    name,
    slug,
    templateType: style || 'entries',
    isStarter: false,
    order: 100,
  });

  res.status(201).json(col);
});

export const updateCollection = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const nameErr = await ensureUniqueName(req.user._id, name, req.params.id);
  if (nameErr) {
    return res.status(400).json({ message: nameErr, errors: { name: nameErr } });
  }

  const col = await Collection.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { name } },
    { new: true, runValidators: true }
  );
  if (!col) {
    return res.status(404).json({ message: 'Collection not found' });
  }

  res.json(col);
});

export const deleteCollection = asyncHandler(async (req, res) => {
  const col = await Collection.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!col) {
    return res.status(404).json({ message: 'Collection not found' });
  }

  await deleteCollectionData(req.user._id, col);
  res.json({ message: 'Collection deleted' });
});

export const bulkDeleteCollections = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'Collection ids are required' });
  }

  const cols = await Collection.find({
    _id: { $in: ids },
    userId: req.user._id,
  });

  for (const col of cols) {
    await Collection.deleteOne({ _id: col._id, userId: req.user._id });
    await deleteCollectionData(req.user._id, col);
  }

  res.json({ message: `Deleted ${cols.length} collection(s)` });
});

export const getCollectionItems = asyncHandler(async (req, res) => {
  const col = await Collection.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!col) {
    return res.status(404).json({ message: 'Collection not found' });
  }
  const items = await CollectionItem.find({
    collectionId: col._id,
    userId: req.user._id,
  }).sort({ createdAt: -1 });
  res.json(items);
});

export const createCollectionItem = asyncHandler(async (req, res) => {
  const col = await Collection.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!col) {
    return res.status(404).json({ message: 'Collection not found' });
  }

  const item = await CollectionItem.create({
    userId: req.user._id,
    collectionId: col._id,
    ...req.body,
  });
  res.status(201).json(item);
});

export const updateCollectionItem = asyncHandler(async (req, res) => {
  const item = await CollectionItem.findOneAndUpdate(
    {
      _id: req.params.itemId,
      collectionId: req.params.id,
      userId: req.user._id,
    },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!item) {
    return res.status(404).json({ message: 'Item not found' });
  }
  res.json(item);
});

export const deleteCollectionItem = asyncHandler(async (req, res) => {
  const item = await CollectionItem.findOneAndDelete({
    _id: req.params.itemId,
    collectionId: req.params.id,
    userId: req.user._id,
  });
  if (!item) {
    return res.status(404).json({ message: 'Item not found' });
  }

  await Resume.updateMany(
    { userId: req.user._id },
    { $pull: { 'sections.$[].config.itemIds': item._id } }
  );

  res.json({ message: 'Item deleted' });
});
