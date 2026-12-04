import Collection from '../models/Collection.js';
import Profile from '../models/Profile.js';
import Summary from '../models/Summary.js';
import User from '../models/User.js';

export const STARTER_COLLECTIONS = [
  { key: 'skills', name: 'Skills', slug: 'skills', templateType: 'skills', order: 0 },
  { key: 'projects', name: 'Projects', slug: 'projects', templateType: 'projects', order: 1 },
  { key: 'experience', name: 'Experience', slug: 'experience', templateType: 'experience', order: 2 },
  { key: 'education', name: 'Education', slug: 'education', templateType: 'education', order: 3 },
  { key: 'summary', name: 'Summary', slug: 'summary', templateType: 'summary', order: 4 },
  { key: 'certifications', name: 'Certifications', slug: 'certifications', templateType: 'entries', order: 5 },
  { key: 'achievements', name: 'Achievements', slug: 'achievements', templateType: 'simple', order: 6 },
];

export async function createStartersForNewUser(userId) {
  const docs = STARTER_COLLECTIONS.map((s) => ({
    userId,
    name: s.name,
    slug: s.slug,
    templateType: s.templateType,
    isStarter: true,
    order: s.order,
  }));
  await Collection.insertMany(docs);
}

export async function migrateExistingUsersToStarters() {
  const users = await User.find({}).select('_id').lean();
  for (const u of users) {
    const existingCount = await Collection.countDocuments({ userId: u._id });
    if (existingCount === 0) {
      await createStartersForNewUser(u._id);
    }

    const summaryCount = await Summary.countDocuments({ userId: u._id });
    if (summaryCount === 0) {
      const profile = await Profile.findOne({ userId: u._id }).lean();
      if (profile?.summary?.trim()) {
        await Summary.create({
          userId: u._id,
          label: 'Default summary',
          text: profile.summary.trim().slice(0, 600),
        });
      }
    }
  }
}
