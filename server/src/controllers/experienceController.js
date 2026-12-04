import Experience from '../models/Experience.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getExperiences = asyncHandler(async (req, res) => {
  const items = await Experience.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });
  res.json(items);
});

export const createExperience = asyncHandler(async (req, res) => {
  const item = await Experience.create({
    userId: req.user._id,
    ...req.body,
  });
  res.status(201).json(item);
});

export const updateExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!item) {
    return res.status(404).json({ message: 'Experience not found' });
  }
  res.json(item);
});

export const deleteExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!item) {
    return res.status(404).json({ message: 'Experience not found' });
  }
  await Resume.updateMany(
    { userId: req.user._id },
    { $pull: { 'sections.$[].config.experienceIds': item._id } }
  );
  res.json({ message: 'Experience deleted' });
});
