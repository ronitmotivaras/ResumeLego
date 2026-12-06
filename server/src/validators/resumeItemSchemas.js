import { z } from 'zod';

/**
 * Strip HTML tags from user-supplied strings and trim whitespace.
 */
export function stripHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>/g, '').trim();
}

const cleanStr = (max) =>
  z
    .string()
    .transform(stripHtml)
    .refine((v) => v.length <= max, { message: `Must be at most ${max} characters` });

const reqCleanStr = (max, label = 'Field') =>
  cleanStr(max).refine((v) => v.length > 0, { message: `${label} is required` });

const cleanStrArray = (maxItemLen, maxItems = 30) =>
  z
    .array(cleanStr(maxItemLen))
    .max(maxItems)
    .transform((arr) => arr.filter(Boolean));

export const SECTION_ITEM_SCHEMAS = {
  projects: z.object({
    id: z.string().max(100).optional(),
    title: reqCleanStr(150, 'Project Title'),
    description: cleanStr(500).optional().default(''),
    techStack: cleanStrArray(50, 30).optional().default([]),
    link: cleanStr(300).optional().default(''),
    startDate: cleanStr(40).optional().default(''),
    endDate: cleanStr(40).optional().default(''),
    bullets: cleanStrArray(400, 30).optional().default([]),
  }),
  experience: z.object({
    id: z.string().max(100).optional(),
    role: reqCleanStr(150, 'Role'),
    company: reqCleanStr(150, 'Company'),
    location: cleanStr(120).optional().default(''),
    startDate: cleanStr(40).optional().default(''),
    endDate: cleanStr(40).optional().default(''),
    bullets: cleanStrArray(400, 30).optional().default([]),
  }),
  education: z.object({
    id: z.string().max(100).optional(),
    institution: reqCleanStr(180, 'Institution'),
    degree: cleanStr(120).optional().default(''),
    field: cleanStr(120).optional().default(''),
    startDate: cleanStr(40).optional().default(''),
    endDate: cleanStr(40).optional().default(''),
    grade: cleanStr(60).optional().default(''),
  }),
  summary: z.object({
    id: z.string().max(100).optional(),
    label: cleanStr(100).optional().default(''),
    text: reqCleanStr(600, 'Summary Text'),
  }),
  skills: z.object({
    id: z.string().max(100).optional(),
    name: reqCleanStr(100, 'Group Name'),
    skills: cleanStrArray(60, 100).optional().default([]),
  }),
  entries: z.object({
    id: z.string().max(100).optional(),
    title: reqCleanStr(180, 'Title'),
    subtitle: cleanStr(180).optional().default(''),
    startDate: cleanStr(40).optional().default(''),
    endDate: cleanStr(40).optional().default(''),
    link: cleanStr(300).optional().default(''),
    bullets: cleanStrArray(400, 30).optional().default([]),
  }),
  simple: z
    .object({
      id: z.string().max(100).optional(),
      text: cleanStr(400).optional().default(''),
      title: cleanStr(400).optional().default(''),
      date: cleanStr(40).optional().default(''),
    })
    .transform((obj) => ({
      ...obj,
      text: obj.text || obj.title,
    }))
    .refine((obj) => obj.text.length > 0, { message: 'Text is required' }),
};

export function getSchemaForSection(section) {
  if (!section) return SECTION_ITEM_SCHEMAS.entries;
  if (section.type === 'collection') {
    const itemType = section.collectionItemType || section.config?.collectionItemType;
    if (itemType === 'simple') return SECTION_ITEM_SCHEMAS.simple;
    if (itemType === 'entries') return SECTION_ITEM_SCHEMAS.entries;
    return z.union([SECTION_ITEM_SCHEMAS.entries, SECTION_ITEM_SCHEMAS.simple]);
  }
  return SECTION_ITEM_SCHEMAS[section.type] || SECTION_ITEM_SCHEMAS.entries;
}

/**
 * Validate and sanitize localItems (max 50 per section) and overrides in sections array.
 * Returns { valid: true, sections } or { valid: false, message }.
 */
export function validateSectionsItems(sections) {
  if (!Array.isArray(sections)) return { valid: true, sections };

  const sanitizedSections = [];
  for (const section of sections) {
    if (!section || typeof section !== 'object') {
      sanitizedSections.push(section);
      continue;
    }

    const config = section.config && typeof section.config === 'object' ? { ...section.config } : {};
    const schema = getSchemaForSection(section);

    if (Array.isArray(config.localItems)) {
      if (config.localItems.length > 50) {
        return { valid: false, message: 'Maximum 50 local items allowed per section' };
      }
      const parsedLocal = [];
      for (const item of config.localItems) {
        const res = schema.safeParse(item);
        if (!res.success) {
          return {
            valid: false,
            message: res.error.issues?.[0]?.message || 'Invalid local item',
          };
        }
        parsedLocal.push({ ...item, ...res.data });
      }
      config.localItems = parsedLocal;
    }

    if (config.overrides && typeof config.overrides === 'object' && !Array.isArray(config.overrides)) {
      const partialSchema = schema.partial();
      const parsedOverrides = {};
      for (const [itemId, overrideVal] of Object.entries(config.overrides)) {
        if (!overrideVal || typeof overrideVal !== 'object') continue;
        const res = partialSchema.safeParse(overrideVal);
        if (!res.success) {
          return {
            valid: false,
            message: res.error.issues?.[0]?.message || 'Invalid override',
          };
        }
        parsedOverrides[itemId] = res.data;
      }
      config.overrides = parsedOverrides;
    }

    sanitizedSections.push({ ...section, config });
  }

  return { valid: true, sections: sanitizedSections };
}
