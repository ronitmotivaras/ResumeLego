import Education from '../models/Education.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getEducations = asyncHandler(async (req, res) => {
  const items = await Education.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });
  res.json(items);
});

export const createEducation = asyncHandler(async (req, res) => {
  const item = await Education.create({
    userId: req.user._id,
    ...req.body,
  });
  res.status(201).json(item);
});

export const updateEducation = asyncHandler(async (req, res) => {
  const item = await Education.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!item) {
    return res.status(404).json({ message: 'Education not found' });
  }
  res.json(item);
});

export const deleteEducation = asyncHandler(async (req, res) => {
  const item = await Education.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!item) {
    return res.status(404).json({ message: 'Education not found' });
  }
  await Resume.updateMany(
    { userId: req.user._id },
    { $pull: { 'sections.$[].config.educationIds': item._id } }
  );
  res.json({ message: 'Education deleted' });
});
