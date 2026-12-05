/**
 * Config-driven field definitions for <ItemForm /> across all resume section types.
 * Each section type maps to an array of field descriptors:
 *   name, label, type ('text' | 'textarea' | 'date' | 'endDateOrPresent' | 'chips' | 'bullets'),
 *   required, maxLength, placeholder, showCounter
 */

export const SECTION_ITEM_FIELDS = {
  projects: [
    { name: 'title', label: 'Project Title', type: 'text', required: true, maxLength: 150, placeholder: 'Enter project name' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 500, placeholder: 'Describe the project in one or two lines' },
    { name: 'techStack', label: 'Tech Stack', type: 'chips', maxLength: 50, placeholder: 'Type a technology, press Enter' },
    { name: 'link', label: 'Link', type: 'text', maxLength: 300, placeholder: 'Enter project link' },
    { name: 'startDate', label: 'Start Date', type: 'text', maxLength: 40, placeholder: 'Enter start date' },
    { name: 'endDate', label: 'End Date', type: 'text', maxLength: 40, placeholder: 'Enter end date' },
    { name: 'bullets', label: 'Highlights / Bullets', type: 'bullets', maxLength: 400, placeholder: 'Describe what you built or improved' },
  ],
  experience: [
    { name: 'role', label: 'Role / Title', type: 'text', required: true, maxLength: 150, placeholder: 'Enter role' },
    { name: 'company', label: 'Company', type: 'text', required: true, maxLength: 150, placeholder: 'Enter company name' },
    { name: 'location', label: 'Location', type: 'text', maxLength: 120, placeholder: 'Enter location' },
    { name: 'startDate', label: 'Start Date', type: 'text', maxLength: 40, placeholder: 'Enter start date' },
    { name: 'endDate', label: 'End Date', type: 'endDateOrPresent', maxLength: 40, placeholder: 'Enter end date' },
    { name: 'bullets', label: 'Highlights / Bullets', type: 'bullets', maxLength: 400, placeholder: 'Describe what you did' },
  ],
  education: [
    { name: 'institution', label: 'Institution', type: 'text', required: true, maxLength: 180, placeholder: 'Enter school or university name' },
    { name: 'degree', label: 'Degree', type: 'text', maxLength: 120, placeholder: 'Enter degree' },
    { name: 'field', label: 'Field of Study', type: 'text', maxLength: 120, placeholder: 'Enter field of study' },
    { name: 'startDate', label: 'Start Date', type: 'text', maxLength: 40, placeholder: 'Enter start date' },
    { name: 'endDate', label: 'End Date', type: 'text', maxLength: 40, placeholder: 'Enter end date' },
    { name: 'grade', label: 'Grade / GPA', type: 'text', maxLength: 60, placeholder: 'Enter grade or GPA' },
  ],
  summary: [
    { name: 'label', label: 'Label', type: 'text', maxLength: 100, placeholder: 'Enter a name for this summary' },
    { name: 'text', label: 'Summary Text', type: 'textarea', required: true, maxLength: 600, showCounter: true, placeholder: 'Write your summary' },
  ],
  skills: [
    { name: 'name', label: 'Group Name', type: 'text', required: true, maxLength: 100, placeholder: 'Enter group name' },
    { name: 'skills', label: 'Skills', type: 'chips', maxLength: 60, placeholder: 'Type a skill, press Enter' },
  ],
  entries: [
    { name: 'title', label: 'Title', type: 'text', required: true, maxLength: 180, placeholder: 'Enter title' },
    { name: 'subtitle', label: 'Subtitle / Issuer', type: 'text', maxLength: 180, placeholder: 'Enter subtitle' },
    { name: 'startDate', label: 'Start Date', type: 'text', maxLength: 40, placeholder: 'Enter start date' },
    { name: 'endDate', label: 'End Date', type: 'text', maxLength: 40, placeholder: 'Enter end date' },
    { name: 'link', label: 'Link', type: 'text', maxLength: 300, placeholder: 'Enter link' },
    { name: 'bullets', label: 'Details / Bullets', type: 'bullets', maxLength: 400, placeholder: 'Add a detail' },
  ],
  simple: [
    { name: 'text', label: 'Text', type: 'textarea', required: true, maxLength: 400, placeholder: 'Enter item' },
    { name: 'date', label: 'Date (optional)', type: 'text', maxLength: 40, placeholder: 'Enter date' },
  ],
};

/**
 * Resolve the field config key for a given section type and optional collection itemType.
 */
export function resolveFieldConfigKey(sectionType, collectionItemType) {
  if (sectionType === 'collection') {
    return collectionItemType === 'simple' ? 'simple' : 'entries';
  }
  return SECTION_ITEM_FIELDS[sectionType] ? sectionType : 'entries';
}
