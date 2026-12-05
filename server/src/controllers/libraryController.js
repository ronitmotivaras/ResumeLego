import Profile from '../models/Profile.js';
import Summary from '../models/Summary.js';
import SkillGroup from '../models/SkillGroup.js';
import Project from '../models/Project.js';
import Experience from '../models/Experience.js';
import Education from '../models/Education.js';
import Collection from '../models/Collection.js';
import CollectionItem from '../models/CollectionItem.js';
import Resume from '../models/Resume.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const PERSONAL_FIELDS = [
  'fullName',
  'phone',
  'email',
  'location',
  'linkedin',
  'github',
  'portfolio',
];

const PERSONAL_FIELD_LABELS = {
  fullName: 'Full name',
  phone: 'Phone',
  email: 'Email',
  location: 'Location',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  portfolio: 'Portfolio',
};

export const getLibrarySummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    profile,
    summariesCount,
    skillsCount,
    projectsCount,
    experienceCount,
    educationCount,
    collections,
    collectionItems,
    resumes,
  ] = await Promise.all([
    Profile.findOne({ userId }).lean(),
    Summary.countDocuments({ userId }),
    SkillGroup.countDocuments({ userId }),
    Project.countDocuments({ userId }),
    Experience.countDocuments({ userId }),
    Education.countDocuments({ userId }),
    Collection.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    CollectionItem.find({ userId }).select('collectionId').lean(),
    Resume.find({ userId, deletedAt: null }).select('sections').lean(),
  ]);

  const filledFields = profile
    ? PERSONAL_FIELDS.filter((f) => Boolean(profile[f]?.trim())).length
    : 0;

  const countMap = new Map();
  for (const item of collectionItems) {
    const k = String(item.collectionId);
    countMap.set(k, (countMap.get(k) || 0) + 1);
  }

  const countByType = {
    skills: skillsCount,
    projects: projectsCount,
    experience: experienceCount,
    education: educationCount,
    summary: summariesCount,
  };

  const missing = PERSONAL_FIELDS.filter(
    (f) => !profile || !String(profile[f] || '').trim()
  ).map((f) => PERSONAL_FIELD_LABELS[f]);

  // Map collectionId -> Set of itemIds for custom/entries/simple collections
  const itemsByCollection = new Map();
  for (const item of collectionItems) {
    const cid = String(item.collectionId);
    if (!itemsByCollection.has(cid)) itemsByCollection.set(cid, new Set());
    itemsByCollection.get(cid).add(String(item._id));
  }

  const countResumesForType = (col) => {
    let count = 0;
    for (const r of resumes) {
      const secs = r.sections || [];
      let used = false;
      for (const sec of secs) {
        const cfg = sec.config || {};
        if (col.templateType === 'skills' && (cfg.skillGroupIds || []).length > 0) {
          used = true;
          break;
        }
        if (col.templateType === 'projects' && (cfg.projectIds || []).length > 0) {
          used = true;
          break;
        }
        if (col.templateType === 'experience' && (cfg.experienceIds || []).length > 0) {
          used = true;
          break;
        }
        if (col.templateType === 'education' && (cfg.educationIds || []).length > 0) {
          used = true;
          break;
        }
        if (col.templateType === 'summary' && cfg.summaryId) {
          used = true;
          break;
        }
        if (
          (col.templateType === 'entries' || col.templateType === 'simple') &&
          (cfg.itemIds || []).length > 0
        ) {
          const itemSet = itemsByCollection.get(String(col._id));
          if (itemSet && cfg.itemIds.some((id) => itemSet.has(String(id)))) {
            used = true;
            break;
          }
        }
      }
      if (used) count += 1;
    }
    return count;
  };

  const rows = collections.map((col) => ({
    _id: col._id,
    name: col.name,
    slug: col.slug,
    templateType: col.templateType,
    isStarter: col.isStarter,
    itemCount:
      col.templateType === 'entries' || col.templateType === 'simple'
        ? countMap.get(String(col._id)) || 0
        : countByType[col.templateType] || 0,
    usedInResumes: countResumesForType(col),
  }));

  res.json({
    personalDetails: {
      filled: filledFields,
      total: PERSONAL_FIELDS.length,
      missing,
    },
    collections: rows,
  });
});

export const getItemUsage = asyncHandler(async (req, res) => {
  const { collectionKey, itemId } = req.params;
  const userId = req.user._id;

  const fieldMap = {
    summary: 'sections.config.summaryId',
    'skill-groups': 'sections.config.skillGroupIds',
    projects: 'sections.config.projectIds',
    experience: 'sections.config.experienceIds',
    education: 'sections.config.educationIds',
    collection: 'sections.config.itemIds',
  };

  const queryPath = fieldMap[collectionKey];
  if (!queryPath) {
    return res.json({ resumes: [] });
  }

  const resumes = await Resume.find({
    userId,
    deletedAt: null,
    [queryPath]: itemId,
  })
    .select('_id title')
    .lean();

  res.json({ resumes });
});
