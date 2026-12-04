import Summary from '../models/Summary.js';
import Profile from '../models/Profile.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSummaries = asyncHandler(async (req, res) => {
  let items = await Summary.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });

  // One-time migration from Profile.summary if user has no saved summaries yet
  if (items.length === 0) {
    const profile = await Profile.findOne({ userId: req.user._id }).lean();
    if (profile?.summary?.trim()) {
      const migrated = await Summary.create({
        userId: req.user._id,
        label: 'Default summary',
        text: profile.summary.trim().slice(0, 600),
      });
      items = [migrated];
    }
  }

  res.json(items);
});

export const createSummary = asyncHandler(async (req, res) => {
  const item = await Summary.create({
    userId: req.user._id,
    ...req.body,
  });
  res.status(201).json(item);
});

export const updateSummary = asyncHandler(async (req, res) => {
  const item = await Summary.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!item) {
    return res.status(404).json({ message: 'Summary not found' });
  }
  res.json(item);
});

export const deleteSummary = asyncHandler(async (req, res) => {
  const item = await Summary.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!item) {
    return res.status(404).json({ message: 'Summary not found' });
  }

  await Resume.updateMany(
    { userId: req.user._id, 'sections.config.summaryId': item._id },
    { $set: { 'sections.$[sec].config.summaryId': null } },
    { arrayFilters: [{ 'sec.config.summaryId': item._id }] }
  );

  res.json({ message: 'Summary deleted' });
});
