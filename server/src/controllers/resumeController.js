import { v4 as uuidv4 } from 'uuid';
import Resume from '../models/Resume.js';
import Profile from '../models/Profile.js';
import SkillGroup from '../models/SkillGroup.js';
import Project from '../models/Project.js';
import Experience from '../models/Experience.js';
import Education from '../models/Education.js';
import Collection from '../models/Collection.js';
import CollectionItem from '../models/CollectionItem.js';
import Summary from '../models/Summary.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generatePdf } from '../services/pdfService.js';
import { validateSectionsItems } from '../validators/resumeItemSchemas.js';

function createDefaultSections() {
  return [
    { id: uuidv4(), type: 'header', title: 'Header', visible: true, order: 0, config: {} },
    { id: uuidv4(), type: 'summary', title: 'Summary', visible: true, order: 1, config: {} },
    { id: uuidv4(), type: 'experience', title: 'Experience', visible: true, order: 2, config: { experienceIds: [] } },
    { id: uuidv4(), type: 'projects', title: 'Projects', visible: true, order: 3, config: { projectIds: [] } },
    { id: uuidv4(), type: 'skills', title: 'Technical Skills', visible: true, order: 4, config: { skillGroupIds: [] } },
    { id: uuidv4(), type: 'education', title: 'Education', visible: true, order: 5, config: { educationIds: [] } },
  ];
}

export async function cleanupOldTrash() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const result = await Resume.deleteMany({
    deletedAt: { $ne: null, $lt: cutoff },
  });
  if (result.deletedCount > 0) {
    console.log(`Cleaned up ${result.deletedCount} expired trashed resume(s)`);
  }
}

export const getResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ userId: req.user._id, deletedAt: null })
    .select('title templateId updatedAt createdAt')
    .sort({ updatedAt: -1 });
  res.json(resumes);
});

export const getTrashResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({
    userId: req.user._id,
    deletedAt: { $ne: null },
  })
    .select('title deletedAt updatedAt')
    .sort({ deletedAt: -1 });
  res.json(resumes);
});

export const createResume = asyncHandler(async (req, res) => {
  const resume = await Resume.create({
    userId: req.user._id,
    title: req.body.title || 'Untitled resume',
    templateId: req.body.templateId || 'classic',
    sections: [],
  });
  res.status(201).json(resume);
});

export const getResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    userId: req.user._id,
    deletedAt: null,
  });
  if (!resume) {
    return res.status(404).json({ message: 'Resume not found' });
  }
  res.json(resume);
});

export const getResumeFull = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    userId: req.user._id,
    deletedAt: null,
  }).lean();

  if (!resume) {
    return res.status(404).json({ message: 'Resume not found' });
  }

  const [profile, summaries, skillGroups, projects, experience, education, collections, collectionItems] =
    await Promise.all([
      Profile.findOne({ userId: req.user._id }).lean(),
      Summary.find({ userId: req.user._id }).lean(),
      SkillGroup.find({ userId: req.user._id }).populate('skillIds').lean(),
      Project.find({ userId: req.user._id }).lean(),
      Experience.find({ userId: req.user._id }).lean(),
      Education.find({ userId: req.user._id }).lean(),
      Collection.find({ userId: req.user._id }).lean(),
      CollectionItem.find({ userId: req.user._id }).lean(),
    ]);

  res.json({
    resume,
    libraries: {
      profile: profile || {},
      summaries,
      skillGroups,
      projects,
      experience,
      education,
      collections,
      collectionItems,
    },
  });
});

export const updateResume = asyncHandler(async (req, res) => {
  const { userId: _ignoredUserId, ...safeBody } = req.body || {};
  if (safeBody.sections) {
    const validation = validateSectionsItems(safeBody.sections);
    if (!validation.valid) {
      return res.status(400).json({ message: validation.message });
    }
    safeBody.sections = validation.sections;
  }

  const keys = Object.keys(safeBody);
  const isTitleOnly = keys.length === 1 && keys[0] === 'title';

  const resume = await Resume.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, deletedAt: null },
    { $set: safeBody },
    { new: true, runValidators: true, timestamps: !isTitleOnly }
  );
  if (!resume) {
    return res.status(404).json({ message: 'Resume not found' });
  }
  res.json(resume);
});

export const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );
  if (!resume) {
    return res.status(404).json({ message: 'Resume not found' });
  }
  res.json({ message: 'Moved to trash', id: resume._id });
});

export const restoreResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, deletedAt: { $ne: null } },
    { $set: { deletedAt: null } },
    { new: true }
  );
  if (!resume) {
    return res.status(404).json({ message: 'Resume not found in trash' });
  }
  res.json(resume);
});

export const permanentDeleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
    deletedAt: { $ne: null },
  });
  if (!resume) {
    return res.status(404).json({ message: 'Resume not found in trash' });
  }
  res.json({ message: 'Resume permanently deleted' });
});

export const emptyTrash = asyncHandler(async (req, res) => {
  await Resume.deleteMany({
    userId: req.user._id,
    deletedAt: { $ne: null },
  });
  res.json({ message: 'Trash emptied' });
});

export const duplicateResume = asyncHandler(async (req, res) => {
  const original = await Resume.findOne({
    _id: req.params.id,
    userId: req.user._id,
    deletedAt: null,
  }).lean();

  if (!original) {
    return res.status(404).json({ message: 'Resume not found' });
  }

  const title = req.body?.title?.trim() || `${original.title} (Copy)`;

  const copy = await Resume.create({
    userId: req.user._id,
    title,
    templateId: original.templateId,
    sections: original.sections,
    theme: original.theme,
  });

  res.status(201).json(copy);
});

export const exportResumePdf = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    userId: req.user._id,
    deletedAt: null,
  }).lean();

  if (!resume) {
    return res.status(404).json({ message: 'Resume not found' });
  }

  const { html } = req.body || {};
  if (!html || typeof html !== 'string') {
    return res.status(400).json({ message: 'HTML content is required' });
  }

  const safeTitle =
    (resume.title || 'resume')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .trim() || 'resume';

  const pdfBuffer = await generatePdf(html);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeTitle}.pdf"`
  );
  res.send(pdfBuffer);
});
