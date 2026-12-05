/**
 * Single source of truth for Typography defaults, font list, color tokens,
 * and WCAG contrast helpers.
 */

export const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter', style: { fontFamily: 'Inter, sans-serif' } },
  { value: 'Roboto', label: 'Roboto', style: { fontFamily: 'Roboto, sans-serif' } },
  { value: 'Lato', label: 'Lato', style: { fontFamily: 'Lato, sans-serif' } },
  { value: 'Open Sans', label: 'Open Sans', style: { fontFamily: '"Open Sans", sans-serif' } },
  { value: 'Source Sans 3', label: 'Source Sans 3', style: { fontFamily: '"Source Sans 3", sans-serif' } },
  { value: 'Merriweather', label: 'Merriweather', style: { fontFamily: 'Merriweather, serif' } },
  { value: 'Playfair Display', label: 'Playfair Display', style: { fontFamily: '"Playfair Display", serif' } },
];

export const TEXT_COLOR_TOKENS = {
  text: '#0f172a',
  muted: '#475569',
  link: '#2563eb',
};

export const DEFAULT_FONT_FAMILY = 'Inter';

export const DEFAULT_TEXT_STYLES = {
  name: { size: 22, weight: 700, italic: false, color: 'text' },
  sectionHeading: { size: 12, weight: 700, italic: false, color: 'text' },
  subHeading: { size: 10.5, weight: 700, italic: false, color: 'text' },
  body: { size: 9.5, weight: 400, italic: false, color: 'text' },
  small: { size: 8.5, weight: 400, italic: false, color: 'muted' },
  link: { size: 8.5, weight: 400, italic: false, color: 'link' },
};

export const TEXT_STYLE_ROWS = [
  { key: 'name', label: 'Name', hint: '', min: 14, max: 40, minContrast: 3 },
  { key: 'sectionHeading', label: 'Section headings', hint: '', min: 8, max: 20, minContrast: 3 },
  { key: 'subHeading', label: 'Sub headings', hint: 'project, company', min: 8, max: 16, minContrast: 4.5 },
  { key: 'body', label: 'Body text', hint: '', min: 8, max: 14, minContrast: 4.5 },
  { key: 'small', label: 'Small text', hint: 'dates', min: 6, max: 12, minContrast: 4.5 },
  { key: 'link', label: 'Links', hint: '', min: 6, max: 14, minContrast: 4.5 },
];

export function resolveTextColor(colorValue, accentColor = '#1e293b') {
  if (!colorValue) return TEXT_COLOR_TOKENS.text;
  if (colorValue === 'accent') return accentColor || '#1e293b';
  if (TEXT_COLOR_TOKENS[colorValue]) return TEXT_COLOR_TOKENS[colorValue];
  return colorValue;
}

export function getWholeResumeFont(theme) {
  return theme?.fontFamily || theme?.fonts?.body?.family || DEFAULT_FONT_FAMILY;
}

export function formatPt(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return '10';
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  return null;
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatioAgainstWhite(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 21;
  const lum = relativeLuminance(rgb);
  return (1 + 0.05) / (lum + 0.05);
}
