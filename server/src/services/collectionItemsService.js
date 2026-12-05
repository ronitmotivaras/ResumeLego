import Summary from '../models/Summary.js';
import SkillGroup from '../models/SkillGroup.js';
import Project from '../models/Project.js';
import Experience from '../models/Experience.js';
import Education from '../models/Education.js';
import CollectionItem from '../models/CollectionItem.js';

/**
 * Returns items for a collection scoped strictly to `userId`.
 */
export async function getCollectionItems(userId, collection) {
  if (!userId || !collection) return [];
  const key = collection.systemKey || collection.templateType;

  switch (key) {
    case 'summary':
      return Summary.find({ userId }).lean();
    case 'skills':
      return SkillGroup.find({ userId }).populate('skillIds').lean();
    case 'projects':
      return Project.find({ userId }).lean();
    case 'experience':
      return Experience.find({ userId }).lean();
    case 'education':
      return Education.find({ userId }).lean();
    case 'entries':
    case 'simple':
    default:
      return CollectionItem.find({
        userId,
        collectionId: collection._id,
      }).lean();
  }
}
