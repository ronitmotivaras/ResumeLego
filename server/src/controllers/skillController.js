import Skill from '../models/Skill.js';
import SkillGroup from '../models/SkillGroup.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json(skills);
});

export const createSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.create({
    userId: req.user._id,
    ...req.body,
  });
  res.status(201).json(skill);
});

export const updateSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!skill) {
    return res.status(404).json({ message: 'Skill not found' });
  }
  res.json(skill);
});

export const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!skill) {
    return res.status(404).json({ message: 'Skill not found' });
  }

  await SkillGroup.updateMany(
    { userId: req.user._id },
    { $pull: { skillIds: skill._id } }
  );

  res.json({ message: 'Skill deleted' });
});
