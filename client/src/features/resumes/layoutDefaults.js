/**
 * Single source of truth for Page layout defaults, presets, and formatting.
 * Matches server/src/models/Resume.js theme defaults.
 */

export const LAYOUT_DEFAULTS = {
  pageSize: 'A4',
  margins: { top: 14, right: 16, bottom: 14, left: 16 },
  lineHeight: 1.35,
  sectionGap: 12,
};

export const LAYOUT_PRESETS = [
  {
    key: 'compact',
    label: 'Compact',
    margins: 10,
    lineHeight: 1.2,
    sectionGap: 8,
  },
  {
    key: 'normal',
    label: 'Normal',
    margins: 15,
    lineHeight: 1.35,
    sectionGap: 12,
  },
  {
    key: 'relaxed',
    label: 'Relaxed',
    margins: 20,
    lineHeight: 1.5,
    sectionGap: 16,
  },
];

export function normalizePageSize(pageSize) {
  return pageSize && String(pageSize).toUpperCase() === 'A4' ? 'A4' : LAYOUT_DEFAULTS.pageSize;
}

export function getLayoutMargins(theme) {
  const m = theme?.margins || {};
  return {
    top: m.top ?? LAYOUT_DEFAULTS.margins.top,
    right: m.right ?? LAYOUT_DEFAULTS.margins.right,
    bottom: m.bottom ?? LAYOUT_DEFAULTS.margins.bottom,
    left: m.left ?? LAYOUT_DEFAULTS.margins.left,
  };
}

export function areMarginsUniform(margins) {
  return (
    margins.top === margins.right &&
    margins.right === margins.bottom &&
    margins.bottom === margins.left
  );
}

export function getAverageMargin(margins) {
  return Math.round((margins.top + margins.right + margins.bottom + margins.left) / 4);
}

export function formatLayoutSummary(theme) {
  const pageSize = normalizePageSize(theme?.pageSize);
  const margins = getLayoutMargins(theme);
  if (!areMarginsUniform(margins)) {
    return `${pageSize}, custom margins`;
  }
  return `${pageSize}, ${Math.round(margins.top)} mm`;
}
