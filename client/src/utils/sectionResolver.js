const DEFAULT_TITLES = {
  header: 'Header',
  summary: 'Summary',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  education: 'Education',
  custom: 'Custom section',
};

const SYSTEM_KEY_TO_TYPE = {
  summary: 'summary',
  skills: 'skills',
  projects: 'projects',
  experience: 'experience',
  education: 'education',
};

export function findCollectionForSection(section, collections = []) {
  if (!section?.collectionId) return null;
  return (
    collections.find((c) => String(c._id) === String(section.collectionId)) || null
  );
}

/**
 * Resolves the effective section type ('header' | 'summary' | 'skills' | 'projects' | 'experience' | 'education' | 'collection' | 'custom')
 * even if a starter collection was saved with type === 'collection'.
 */
export function resolveSectionType(section, collections = []) {
  if (!section) return 'custom';
  if (section.type && section.type !== 'collection') {
    return section.type;
  }
  const col = findCollectionForSection(section, collections);
  if (col?.systemKey && SYSTEM_KEY_TO_TYPE[col.systemKey]) {
    return SYSTEM_KEY_TO_TYPE[col.systemKey];
  }
  if (col?.templateType && SYSTEM_KEY_TO_TYPE[col.templateType]) {
    return SYSTEM_KEY_TO_TYPE[col.templateType];
  }
  return section.type || 'collection';
}

/**
 * Ensures every section always has a non-empty title.
 */
export function resolveSectionTitle(section, collections = []) {
  if (section?.title && section.title.trim()) {
    return section.title;
  }
  const col = findCollectionForSection(section, collections);
  if (col?.name && col.name.trim()) {
    return col.name;
  }
  const effectiveType = resolveSectionType(section, collections);
  return DEFAULT_TITLES[effectiveType] || 'Section';
}

/**
 * Resolves the library items for a section based on its effective type.
 */
export function resolveSectionItems(section, libraries = {}) {
  const effectiveType = resolveSectionType(section, libraries?.collections || []);
  switch (effectiveType) {
    case 'summary':
      return libraries?.summaries || [];
    case 'skills':
      return libraries?.skillGroups || [];
    case 'projects':
      return libraries?.projects || [];
    case 'experience':
      return libraries?.experience || [];
    case 'education':
      return libraries?.education || [];
    case 'collection':
      return (libraries?.collectionItems || []).filter(
        (item) => String(item.collectionId) === String(section?.collectionId)
      );
    default:
      return [];
  }
}
