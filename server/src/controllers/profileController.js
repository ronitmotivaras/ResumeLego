import Profile from '../models/Profile.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  let profile = await Profile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await Profile.create({
      userId: req.user._id,
      fullName: req.user.name || '',
      email: req.user.email || '',
    });
  }
  res.json(profile);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: req.body },
    { new: true, upsert: true, runValidators: true }
  );
  res.json(profile);
});
