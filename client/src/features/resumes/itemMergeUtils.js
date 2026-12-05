import {
  projectsApi,
  experienceApi,
  educationApi,
  collectionsApi,
  summariesApi,
  skillGroupsApi,
} from '../../api/libraryApi';

export function isLocalItemId(id) {
  return typeof id === 'string' && id.startsWith('local_');
}

export function generateLocalId() {
  return `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Create a Library item for the given section type and return the created record.
 */
export async function createLibraryItemForSection(section, data) {
  const type = section?.type;
  if (type === 'projects') {
    const res = await projectsApi.create(data);
    return res.data;
  }
  if (type === 'experience') {
    const res = await experienceApi.create(data);
    return res.data;
  }
  if (type === 'education') {
    const res = await educationApi.create(data);
    return res.data;
  }
  if (type === 'summary') {
    const res = await summariesApi.create(data);
    return res.data;
  }
  if (type === 'skills') {
    const res = await skillGroupsApi.create({ name: data.name, skills: data.skills || [] });
    return res.data;
  }
  if (type === 'collection' && section.collectionId) {
    const res = await collectionsApi.createItem(section.collectionId, data);
    return res.data;
  }
  throw new Error(`Unsupported section type for Library creation: ${type}`);
}

/**
 * Resolve an item by ID from either section.config.localItems or a Library Map,
 * then merge any per-resume overrides from section.config.overrides[id].
 */
export function resolveSectionItem(id, libraryMap, cfg) {
  if (!id) return null;
  const local = Array.isArray(cfg?.localItems)
    ? cfg.localItems.find((it) => it.id === id)
    : null;
  const base = local || (libraryMap ? libraryMap.get(id) : null);
  if (!base) return null;
  const override = cfg?.overrides?.[id];
  return override ? { ...base, ...override } : base;
}
