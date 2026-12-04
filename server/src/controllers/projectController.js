import Project from '../models/Project.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });
  res.json(projects);
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({
    userId: req.user._id,
    ...req.body,
  });
  res.status(201).json(project);
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  res.json(project);
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  await Resume.updateMany(
    { userId: req.user._id },
    { $pull: { 'sections.$[].config.projectIds': project._id } }
  );
  res.json({ message: 'Project deleted' });
});
