import SkillGroup from '../models/SkillGroup.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSkillGroups = asyncHandler(async (req, res) => {
  const groups = await SkillGroup.find({ userId: req.user._id })
    .populate('skillIds')
    .sort({ createdAt: -1 });
  res.json(groups);
});

export const createSkillGroup = asyncHandler(async (req, res) => {
  const group = await SkillGroup.create({
    userId: req.user._id,
    ...req.body,
  });
  const populated = await group.populate('skillIds');
  res.status(201).json(populated);
});

export const updateSkillGroup = asyncHandler(async (req, res) => {
  const group = await SkillGroup.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('skillIds');

  if (!group) {
    return res.status(404).json({ message: 'Skill group not found' });
  }
  res.json(group);
});

export const deleteSkillGroup = asyncHandler(async (req, res) => {
  const group = await SkillGroup.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!group) {
    return res.status(404).json({ message: 'Skill group not found' });
  }
  await Resume.updateMany(
    { userId: req.user._id },
    { $pull: { 'sections.$[].config.skillGroupIds': group._id } }
  );
  res.json({ message: 'Skill group deleted' });
});
