import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import {
  getLayoutMargins,
  areMarginsUniform,
  getAverageMargin,
  LAYOUT_DEFAULTS,
} from './layoutDefaults';
import { Mail, Phone, MapPin, Globe, Code } from 'lucide-react';
import { normalizeLink } from '../../utils/linkUtils';
import { resolveSectionItem } from './itemMergeUtils';

function LinkedinIcon({ className = 'h-3 w-3 shrink-0' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GithubIcon({ className = 'h-3 w-3 shrink-0' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatResumeDate(val) {
  if (!val) return '';
  const str = String(val).trim();
  const match = str.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (match) {
    const year = match[1];
    const monthIdx = parseInt(match[2], 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${MONTHS[monthIdx]} ${year}`;
    }
  }
  return str;
}
import { useEditorUIStore } from '../../store/useEditorUIStore';
import {
  resolveSectionType,
  resolveSectionTitle,
} from '../../utils/sectionResolver';
import {
  DEFAULT_TEXT_STYLES,
  getWholeResumeFont,
  resolveTextColor,
} from './typographyDefaults';
import { resolveProjectLinks } from '../../utils/linkUtils';
import { resolveCollectionKind } from './CollectionItemDialogForm';

const A4_WIDTH_PX = 794; // 210mm at 96dpi
const A4_HEIGHT_PX = 1123; // 297mm at 96dpi

function fontCss(f, wholeFont = 'Inter', accent = '#1e293b', fallbackColor = undefined, isHovered = false) {
  if (!f) return {};
  const style = {
    fontFamily: `'${wholeFont || 'Inter'}', sans-serif`,
    fontSize: `${f.size || 10}pt`,
    fontWeight: f.weight || '400',
    fontStyle: f.italic ? 'italic' : 'normal',
  };
  if (f.color) {
    style.color = resolveTextColor(f.color, accent);
  } else if (fallbackColor) {
    style.color = fallbackColor;
  }
  if (isHovered) {
    style.outline = '2px solid rgba(59, 130, 246, 0.55)';
    style.outlineOffset = '2px';
    style.borderRadius = '2px';
  }
  return style;
}

export default function ResumePreview({ libraries, onPageCountChange, scrollContainerRef }) {
  const { resume, selectSection, addSection } = useEditorStore();
  const { zoom, fitMode, zoomBy, openSection, setComputedScale, setZoom, showMarginGuides, setPageCount, hoveredTextStyle } = useEditorUIStore();
  const containerRef = useRef(null);
  const holderRef = useRef(null);
  const pageRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [localPageCount, setLocalPageCount] = useState(1);
  const lastSizeRef = useRef({ w: 0, h: 0, mode: null, z: null });
  const scaleRef = useRef(1);
  scaleRef.current = scale;
  const pointerAnchorRef = useRef(null);
  const pendingAnchorRef = useRef(null);

  const captureAnchor = useCallback((anchor) => {
    const scrollEl = scrollContainerRef?.current;
    const holderEl = holderRef.current;
    if (!scrollEl || !holderEl) return null;
    const scrollRect = scrollEl.getBoundingClientRect();
    const holderRect = holderEl.getBoundingClientRect();
    const holderLeft = holderRect.left - scrollRect.left + scrollEl.scrollLeft;
    const holderTop = holderRect.top - scrollRect.top + scrollEl.scrollTop;
    const oldScale = scaleRef.current || 1;
    return {
      contentX: (scrollEl.scrollLeft + anchor.x - holderLeft) / oldScale,
      contentY: (scrollEl.scrollTop + anchor.y - holderTop) / oldScale,
      anchorX: anchor.x,
      anchorY: anchor.y,
    };
  }, [scrollContainerRef]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let rafId = null;

    const updateScale = (force = false) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const prev = lastSizeRef.current;
      if (!force && prev.w === w && prev.h === h && prev.mode === fitMode && prev.z === zoom) {
        return;
      }
      const modeChangedToFit = prev.mode !== fitMode && fitMode !== 'manual';
      lastSizeRef.current = { w, h, mode: fitMode, z: zoom };

      let nextScale = 1;
      if (fitMode === 'manual') {
        nextScale = Math.max(0.25, Math.min(2.0, zoom / 100));
        const scrollEl = scrollContainerRef?.current;
        if (scrollEl) {
          const anchor = pointerAnchorRef.current || {
            x: scrollEl.clientWidth / 2,
            y: scrollEl.clientHeight / 2,
          };
          pointerAnchorRef.current = null;
          pendingAnchorRef.current = captureAnchor(anchor);
        }
      } else {
        const availW = Math.max(240, w - 32);
        const availH = Math.max(320, h - 32);
        if (fitMode === 'page') {
          nextScale = Math.max(0.25, Math.min(availW / A4_WIDTH_PX, availH / A4_HEIGHT_PX, 2.0));
        } else {
          nextScale = Math.max(0.25, Math.min(availW / A4_WIDTH_PX, 2.0));
        }
        if (modeChangedToFit) {
          pendingAnchorRef.current = { type: 'top' };
        }
      }
      setScale(nextScale);
      setComputedScale(nextScale);
    };

    updateScale(true);
    const observer = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => updateScale(false));
    });
    observer.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [fitMode, zoom, setComputedScale, scrollContainerRef, captureAnchor]);

  useLayoutEffect(() => {
    const pending = pendingAnchorRef.current;
    const scrollEl = scrollContainerRef?.current;
    const holderEl = holderRef.current;
    if (!pending || !scrollEl || !holderEl) return;
    pendingAnchorRef.current = null;

    if (pending.type === 'top') {
      scrollEl.scrollTop = 0;
      return;
    }

    const scrollRect = scrollEl.getBoundingClientRect();
    const holderRect = holderEl.getBoundingClientRect();
    const newHolderLeft = holderRect.left - scrollRect.left + scrollEl.scrollLeft;
    const newHolderTop = holderRect.top - scrollRect.top + scrollEl.scrollTop;

    scrollEl.scrollLeft = pending.contentX * scale + newHolderLeft - pending.anchorX;
    scrollEl.scrollTop = pending.contentY * scale + newHolderTop - pending.anchorY;
  }, [scale, scrollContainerRef]);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    if (!scrollEl) return;
    let wheelRaf = null;
    let lastEvent = null;

    const onWheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      lastEvent = e;
      if (wheelRaf) return;
      wheelRaf = requestAnimationFrame(() => {
        wheelRaf = null;
        const ev = lastEvent;
        if (!ev) return;
        const rect = scrollEl.getBoundingClientRect();
        const anchor = {
          x: ev.clientX - rect.left,
          y: ev.clientY - rect.top,
        };
        const oldScale = scaleRef.current || 1;
        const oldPercent = Math.round(oldScale * 100);
        let newPercent = Math.round(oldScale * Math.exp(-ev.deltaY * 0.002) * 100);
        if (newPercent === oldPercent && ev.deltaY !== 0) {
          newPercent = oldPercent + (ev.deltaY < 0 ? 1 : -1);
        }
        newPercent = Math.max(25, Math.min(200, newPercent));
        if (newPercent !== oldPercent) {
          pointerAnchorRef.current = anchor;
          setZoom(newPercent);
        }
      });
    };

    scrollEl.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      scrollEl.removeEventListener('wheel', onWheel);
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
    };
  }, [scrollContainerRef, setZoom]);

  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const updatePages = () => {
      const count = Math.max(1, Math.ceil(el.scrollHeight / A4_HEIGHT_PX));
      setLocalPageCount(count);
      setPageCount(count);
      onPageCountChange?.(count);
    };
    updatePages();
    const observer = new ResizeObserver(updatePages);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onPageCountChange, setPageCount, resume]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) zoomBy(5);
        else if (e.deltaY > 0) zoomBy(-5);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const handleSelectFromPreview = (secId) => {
    selectSection(secId);
    openSection(secId);
  };

  if (!resume || !libraries) return null;

  const {
    profile = {},
    summaries = [],
    skillGroups = [],
    projects = [],
    experience = [],
    education = [],
    collections = [],
    collectionItems = [],
  } = libraries;

  const summaryMap = new Map(summaries.map((s) => [s._id, s]));

  const skillGroupMap = new Map(skillGroups.map((g) => [g._id, g]));
  const projectMap = new Map(projects.map((p) => [p._id, p]));
  const expMap = new Map(experience.map((e) => [e._id, e]));
  const eduMap = new Map(education.map((ed) => [ed._id, ed]));
  const collectionMap = new Map(collections.map((c) => [c._id, c]));
  const collectionItemMap = new Map(collectionItems.map((i) => [i._id, i]));

  const theme = resume.theme || {};
  const margins = getLayoutMargins(theme);
  const marginsUniform = areMarginsUniform(margins);
  const avgMargin = getAverageMargin(margins);
  const wholeFont = getWholeResumeFont(theme);
  const accent = theme.accentColor || '#1e293b';
  const rawFonts = theme.fonts || {};
  const fonts = {
    name: { ...DEFAULT_TEXT_STYLES.name, ...rawFonts.name, color: rawFonts.name?.color },
    sectionHeading: { ...DEFAULT_TEXT_STYLES.sectionHeading, ...rawFonts.sectionHeading, color: rawFonts.sectionHeading?.color },
    subHeading: { ...DEFAULT_TEXT_STYLES.subHeading, ...rawFonts.subHeading, color: rawFonts.subHeading?.color },
    body: { ...DEFAULT_TEXT_STYLES.body, ...rawFonts.body, color: rawFonts.body?.color },
    small: { ...DEFAULT_TEXT_STYLES.small, ...rawFonts.small, color: rawFonts.small?.color },
    link: { ...DEFAULT_TEXT_STYLES.link, ...rawFonts.link, color: rawFonts.link?.color },
  };
  const isModern = resume.templateId === 'modern';

  const visibleSections = [...resume.sections]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const headingStyle = {
    ...fontCss(
      fonts.sectionHeading,
      wholeFont,
      accent,
      isModern ? accent : '#0f172a',
      hoveredTextStyle === 'sectionHeading'
    ),
    borderBottom: isModern ? `2px solid ${accent}` : '1px solid #cbd5e1',
    paddingBottom: '2px',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    breakAfter: 'avoid',
  };

  return (
    <div ref={containerRef} className="w-full">
      <div
        ref={holderRef}
        style={{
          width: `${A4_WIDTH_PX * scale}px`,
          height: `${A4_HEIGHT_PX * localPageCount * scale}px`,
          margin: '0 auto',
          position: 'relative',
        }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            width: `${A4_WIDTH_PX}px`,
          }}
        >
        <div
          id="resume-preview-sheet"
          className="relative bg-white text-slate-900 shadow-lg"
          style={{
            width: '210mm',
            minHeight: '297mm',
            padding: `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
            lineHeight: theme.lineHeight || LAYOUT_DEFAULTS.lineHeight,
            ...fontCss(fonts.body),
          }}
        >
      {showMarginGuides && (
        <div
          data-export-ignore="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            padding: `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
          }}
        >
          <div className="relative h-full w-full border border-dashed border-sky-400/90">
            <span className="absolute -top-5 left-0 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 border border-sky-200">
              Margins: {marginsUniform ? `${avgMargin} mm` : 'custom'}
            </span>
          </div>
        </div>
      )}
      {resume.sections.length === 0 ? (
        <div
          data-export-ignore="true"
          className="relative h-[240mm] flex items-center justify-center select-none"
        >
          <span className="absolute top-0 right-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
            Editor only
          </span>
          <div className="max-w-xs w-full rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm space-y-3">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <FileText className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900">Your resume is empty</h3>
              <p className="text-xs text-slate-500">
                Start with your header. Then add the sections you need.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addSection('header')}
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Add header
            </button>
            <p className="text-[11px] text-slate-400">Or pick a section on the left</p>
          </div>
        </div>
      ) : visibleSections.length === 0 ? (
        <div
          data-export-ignore="true"
          className="h-[240mm] flex items-center justify-center text-sm text-slate-400 select-none"
        >
          Add a section to get started
        </div>
      ) : null}
      {visibleSections.map((sec) => {
        const cfg = sec.config || {};
        const effectiveType = resolveSectionType(sec, libraries?.collections || []);
        const sectionTitle = resolveSectionTitle(sec, libraries?.collections || []);

        if (effectiveType === 'header') {
          const vf = cfg.visibleFields || {};
          const headerTheme = theme.header || {};
          const layout = headerTheme.layout || (isModern ? 'left' : 'centered');
          const showIcons = headerTheme.showIcons !== false;
          const linkTextMode = headerTheme.linkText || 'short';
          const separator = headerTheme.separator || '|';
          const isLeft = layout === 'left';

          const seen = new Set();
          const contactOrder = Array.isArray(cfg.contactOrder) && cfg.contactOrder.length === 3
            ? cfg.contactOrder
            : ['email', 'phone', 'location'];
          const linksOrder = Array.isArray(cfg.linksOrder) && cfg.linksOrder.length === 3
            ? cfg.linksOrder
            : ['linkedin', 'github', 'portfolio'];

          const isOn = (key, defaultOn) =>
            vf[key] !== undefined ? vf[key] : defaultOn;

          const rv = cfg.resumeValues || {};
          const getVal = (key, fallback) =>
            rv[key] !== undefined ? rv[key] : fallback;

          const contactLine = [];
          const contactMap = {
            email: () => {
              const v = getVal('email', profile.email)?.trim();
              if (!v || !isOn('email', true)) return null;
              return { key: 'email', display: v, href: `mailto:${v}`, Icon: Mail };
            },
            phone: () => {
              const v = getVal('phone', profile.phone)?.trim();
              if (!v || !isOn('phone', true)) return null;
              return { key: 'phone', display: v, href: null, Icon: Phone };
            },
            location: () => {
              const v = getVal('location', profile.location)?.trim();
              if (!v || !isOn('location', true)) return null;
              return { key: 'location', display: v, href: null, Icon: MapPin };
            },
          };
          for (const k of contactOrder) {
            const item = contactMap[k]?.();
            if (item && !seen.has(item.display.toLowerCase())) {
              seen.add(item.display.toLowerCase());
              contactLine.push(item);
            }
          }

          const linksLine = [];
          const linkMap = {
            linkedin: { label: 'LinkedIn', raw: getVal('linkedin', profile.linkedin), Icon: LinkedinIcon, defaultOn: true },
            github: { label: 'GitHub', raw: getVal('github', profile.github), Icon: GithubIcon, defaultOn: true },
            portfolio: { label: 'Portfolio', raw: getVal('portfolio', profile.portfolio), Icon: Globe, defaultOn: false },
          };
          for (const k of linksOrder) {
            const meta = linkMap[k];
            if (!meta || !isOn(k, meta.defaultOn)) continue;
            const norm = normalizeLink(k, meta.raw);
            if (!norm.valid || seen.has(norm.href.toLowerCase())) continue;
            seen.add(norm.href.toLowerCase());
            linksLine.push({
              key: k,
              display: linkTextMode === 'short' ? meta.label : norm.display,
              href: norm.href,
              Icon: meta.Icon,
            });
          }

          const allCustomFields = [
            ...(profile.customFields || []),
            ...(Array.isArray(cfg.resumeCustomLinks) ? cfg.resumeCustomLinks : []),
          ];
          const rawCustom = allCustomFields.map((cf, idx) => ({
            key: `custom_${cf._id || idx}`,
            label: cf.label?.trim() || 'Link',
            raw: cf.value,
          }));
          const savedOtherOrder = Array.isArray(cfg.otherLinksOrder) ? cfg.otherLinksOrder : [];
          const customByKey = new Map(rawCustom.map((c) => [c.key, c]));
          const orderedCustom = [
            ...savedOtherOrder.map((k) => customByKey.get(k)).filter(Boolean),
            ...rawCustom.filter((c) => !savedOtherOrder.includes(c.key)),
          ];
          for (const cf of orderedCustom) {
            if (!isOn(cf.key, false)) continue;
            const norm = normalizeLink('custom', cf.raw);
            if (!norm.valid || seen.has(norm.href.toLowerCase())) continue;
            seen.add(norm.href.toLowerCase());
            linksLine.push({
              key: cf.key,
              display: linkTextMode === 'short' ? cf.label : norm.display,
              href: norm.href,
              Icon: Code,
            });
          }

          const renderLine = (lineItems) => (
            <div
              style={{ ...fontCss(fonts.small), color: '#475569', marginTop: '4px' }}
              className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 ${
                isLeft ? 'justify-start' : 'justify-center'
              }`}
            >
              {lineItems.map((item, idx) => {
                const Icon = item.Icon;
                const content = (
                  <span className="inline-flex items-center gap-1">
                    {showIcons && Icon && <Icon className="h-3 w-3 shrink-0" />}
                    <span>{item.display}</span>
                  </span>
                );
                return (
                  <span key={item.key} className="inline-flex items-center gap-3">
                    {!showIcons && idx > 0 && separator !== ' ' && (
                      <span className="text-slate-300">{separator}</span>
                    )}
                    {item.href ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="hover:underline"
                      >
                        {content}
                      </a>
                    ) : (
                      content
                    )}
                  </span>
                );
              })}
            </div>
          );

          return (
            <header
              key={sec.id}
              id={`preview-section-${sec.id}`}
              onClick={() => handleSelectFromPreview(sec.id)}
              className="cursor-pointer hover:outline hover:outline-1 hover:outline-slate-300 rounded print:outline-none"
              style={{
                marginBottom: `${theme.sectionGap ?? theme.sectionSpacing ?? 12}pt`,
                borderLeft: isModern ? `4px solid ${accent}` : 'none',
                paddingLeft: isModern ? '10px' : '0',
                textAlign: isLeft ? 'left' : 'center',
              }}
            >
              {cfg.showName !== false && getVal('fullName', profile.fullName)?.trim() && (
                <div style={{ ...fontCss(fonts.name), color: isModern ? accent : '#0f172a' }}>
                  {getVal('fullName', profile.fullName).trim()}
                </div>
              )}
              {cfg.showHeadline === true && rv.headline?.trim() && (
                <div style={{ ...fontCss(fonts.subHeading), color: '#475569', marginTop: '2px' }}>
                  {rv.headline.trim()}
                </div>
              )}
              {contactLine.length > 0 && renderLine(contactLine)}
              {linksLine.length > 0 && renderLine(linksLine)}
            </header>
          );
        }

        const localSummary = cfg.localItems?.[0];
        const resolvedSummary = resolveSectionItem(cfg.summaryId, summaryMap, cfg);
        const summaryText =
          cfg.summaryOverride?.trim() ||
          localSummary?.content?.trim() ||
          localSummary?.text?.trim() ||
          resolvedSummary?.text ||
          resolvedSummary?.content ||
          '';
        if (effectiveType === 'summary') {
          if (!summaryText) {
            return renderEmptyPlaceholder('No summary added yet. Add one in the settings.');
          }
          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <p style={fontCss(fonts.body)}>{summaryText}</p>
            </section>
          );
        }

        function renderEmptyPlaceholder(text) {
          return (
          <section
            key={sec.id}
            id={`preview-section-${sec.id}`}
            onClick={() => handleSelectFromPreview(sec.id)}
            className="cursor-pointer hover:outline hover:outline-1 hover:outline-slate-300 rounded print:hidden"
            style={{ marginBottom: `${theme.sectionGap ?? theme.sectionSpacing ?? 12}pt` }}
          >
            <h2 style={headingStyle}>{sec.title}</h2>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded border border-dashed border-slate-300 bg-slate-50/70 px-2.5 py-2 text-[11px] text-slate-400">
              <span>{text}</span>
              <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Editor only
              </span>
            </div>
          </section>
          );
        }

        if (effectiveType === 'skills') {
          const localGroups = Array.isArray(cfg.localItems) ? cfg.localItems : [];
          const localGroupMap = new Map(localGroups.map((g) => [g._id, g]));
          const selectedGroups = (cfg.skillGroupIds || [])
            .map((id) => localGroupMap.get(id) || resolveSectionItem(id, skillGroupMap, cfg))
            .filter(Boolean);
          if (selectedGroups.length === 0) {
            return renderEmptyPlaceholder('No skill groups added yet. Add them in the settings.');
          }
          const hidden = cfg.hiddenSkillIds || [];
          const displayMode = cfg.skillDisplayMode || 'grouped';

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              {displayMode === 'single' ? (
                <p style={fontCss(fonts.body)}>
                  {selectedGroups
                    .flatMap((g) => g.skillIds || [])
                    .filter((s) => !hidden.includes(s._id))
                    .map((s) => s.name)
                    .join(', ')}
                </p>
              ) : (
                <div className="space-y-1">
                  {selectedGroups.map((g) => {
                    const order = cfg.skillOrder?.[g._id];
                    const extraSkills = cfg.extraSkillsByGroup?.[g._id] || [];
                    const rawSkills = [...(g.skillIds || []), ...extraSkills];
                    const orderedSkills = Array.isArray(order)
                      ? [
                          ...order
                            .map((id) => rawSkills.find((s) => s._id === id))
                            .filter(Boolean),
                          ...rawSkills.filter((s) => !order.includes(s._id)),
                        ]
                      : rawSkills;
                    const visibleSkills = orderedSkills.filter(
                      (s) => !hidden.includes(s._id)
                    );
                    return (
                      <div key={g._id} style={fontCss(fonts.body)}>
                        <span style={fontCss(fonts.subHeading)}>
                          {g.name}
                          {visibleSkills.length > 0 ? ': ' : ''}
                        </span>
                        {visibleSkills.length > 0 && (
                          <span>{visibleSkills.map((s) => s.name).join(', ')}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        }

        if (effectiveType === 'experience') {
          const items = (cfg.experienceIds || [])
            .map((id) => resolveSectionItem(id, expMap, cfg))
            .filter(Boolean);
          if (items.length === 0) {
            return renderEmptyPlaceholder('No entries added yet. Add them in the settings.');
          }
          const hiddenDetails = cfg.hiddenDetailsIds || [];

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <div className="space-y-2.5">
                {items.map((exp) => (
                  <div key={exp._id}>
                    <div className="flex justify-between items-baseline gap-2">
                      <div style={fontCss(fonts.subHeading)}>
                        {exp.role} — {exp.company}
                      </div>
                      <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0">
                        {[exp.location, `${formatResumeDate(exp.startDate)} – ${exp.current ? 'Present' : formatResumeDate(exp.endDate)}`]
                          .filter(Boolean)
                          .join(' | ')}
                      </div>
                    </div>
                    {!hiddenDetails.includes(exp._id) && exp.bullets?.length > 0 && (
                      <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5">
                        {exp.bullets.map((b, i) => (
                          <li key={i} style={fontCss(fonts.body)}>
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (effectiveType === 'projects') {
          const items = (cfg.projectIds || [])
            .map((id) => resolveSectionItem(id, projectMap, cfg))
            .filter(Boolean);
          if (items.length === 0) {
            return renderEmptyPlaceholder('No entries added yet. Add them in the settings.');
          }
          const hiddenDetails = cfg.hiddenDetailsIds || [];

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <div className="space-y-2.5">
                {items.map((p) => {
                  const { githubLink, liveLink } = resolveProjectLinks(p);
                  const hasLinks = Boolean(githubLink || liveLink);
                  const hasDates = Boolean(p.startDate || p.endDate);
                  const linkStyle = fontCss(
                    fonts.link,
                    wholeFont,
                    accent,
                    '#2563eb',
                    hoveredTextStyle === 'link'
                  );
                  return (
                  <div key={p._id}>
                    <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-0.5">
                      <div style={fontCss(fonts.subHeading)} className="min-w-0">
                        {p.title}
                        {p.techStack?.length > 0 && (
                          <span style={{ ...fontCss(fonts.small), color: '#475569', fontWeight: 400 }}>
                            {' '}
                            ({p.techStack.join(', ')})
                          </span>
                        )}
                      </div>
                      {(hasLinks || hasDates) && (
                        <div className="ml-auto flex items-center gap-2.5 shrink-0">
                          {hasLinks && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap" style={linkStyle}>
                              {githubLink && (
                                <a
                                  href={githubLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 whitespace-nowrap hover:underline"
                                  style={{ color: 'inherit' }}
                                >
                                  <svg
                                    aria-hidden="true"
                                    viewBox="0 0 16 16"
                                    fill="currentColor"
                                    className="h-3 w-3 shrink-0"
                                  >
                                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                                  </svg>
                                  GitHub
                                </a>
                              )}
                              {githubLink && liveLink && (
                                <span aria-hidden="true" className="text-slate-300">|</span>
                              )}
                              {liveLink && (
                                <a
                                  href={liveLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 whitespace-nowrap hover:underline"
                                  style={{ color: 'inherit' }}
                                >
                                  <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-3 w-3 shrink-0"
                                  >
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <polyline points="15 3 21 3 21 9" />
                                    <line x1="10" y1="14" x2="21" y2="3" />
                                  </svg>
                                  Live
                                </a>
                              )}
                            </span>
                          )}
                          {hasDates && (
                            <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0 whitespace-nowrap">
                              {[formatResumeDate(p.startDate), formatResumeDate(p.endDate)].filter(Boolean).join(' – ')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {!hiddenDetails.includes(p._id) && p.description && (
                      <p style={fontCss(fonts.body)} className="mt-0.5">
                        {p.description}
                      </p>
                    )}
                    {!hiddenDetails.includes(p._id) && p.bullets?.length > 0 && (
                      <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5">
                        {p.bullets.map((b, i) => (
                          <li key={i} style={fontCss(fonts.body)}>
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  );
                })}
              </div>
            </section>
          );
        }

        if (effectiveType === 'education') {
          const items = (cfg.educationIds || [])
            .map((id) => resolveSectionItem(id, eduMap, cfg))
            .filter(Boolean);
          if (items.length === 0) {
            return renderEmptyPlaceholder('No entries added yet. Add them in the settings.');
          }

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <div className="space-y-1.5">
                {items.map((ed) => (
                  <div key={ed._id} className="flex justify-between items-baseline gap-2">
                    <div>
                      <span style={fontCss(fonts.subHeading)}>
                        {ed.degree}
                        {ed.field ? ` in ${ed.field}` : ''}
                      </span>
                      <span style={fontCss(fonts.body)}> — {ed.institution}</span>
                      {ed.grade && (
                        <span
                          style={{ ...fontCss(fonts.small), color: '#64748b' }}
                          className="ml-2 whitespace-nowrap"
                        >
                          {ed.grade}
                        </span>
                      )}
                    </div>
                    {(ed.startDate || ed.endDate) && (
                      <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0">
                        {[formatResumeDate(ed.startDate), formatResumeDate(ed.endDate)].filter(Boolean).join(' – ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (effectiveType === 'collection') {
          const col = collectionMap.get(sec.collectionId);
          const items = (cfg.itemIds || [])
            .map((id) => resolveSectionItem(id, collectionItemMap, cfg))
            .filter(Boolean);
          if (!col || items.length === 0) {
            return renderEmptyPlaceholder('No entries added yet. Add them in the settings.');
          }

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              {col.style === 'simple' ? (
                <ul className="list-disc list-outside ml-4 space-y-0.5">
                  {items.map((item) => (
                    <li key={item._id} style={fontCss(fonts.body)}>
                      {item.text}
                      {item.date && (
                        <span style={{ ...fontCss(fonts.small), color: '#475569' }}>
                          {' '}
                          ({item.date})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="space-y-2.5">
                  {items.map((item) => {
                    const colKind = resolveCollectionKind(col);
                    const itemLink = (item.link || '').trim();
                    const hasDates = Boolean(item.startDate || item.endDate);
                    const linkStyle = fontCss(
                      fonts.link,
                      wholeFont,
                      accent,
                      '#2563eb',
                      hoveredTextStyle === 'link'
                    );
                    const linkLabel = colKind === 'certification' ? 'Credential' : 'Link';
                    return (
                    <div key={item._id}>
                      <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-0.5">
                        <div style={fontCss(fonts.subHeading)} className="min-w-0">
                          {item.title}
                          {item.subtitle && (
                            <span style={{ ...fontCss(fonts.body), fontWeight: 400 }}>
                              {' '}
                              — {item.subtitle}
                            </span>
                          )}
                        </div>
                        {(itemLink || hasDates) && (
                          <div className="ml-auto flex items-center gap-2.5 shrink-0">
                            {itemLink && (
                              <a
                                href={itemLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 whitespace-nowrap hover:underline"
                                style={linkStyle}
                              >
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="h-3 w-3 shrink-0"
                                >
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                  <polyline points="15 3 21 3 21 9" />
                                  <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                                {linkLabel}
                              </a>
                            )}
                            {hasDates && (
                              <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0 whitespace-nowrap">
                                {[formatResumeDate(item.startDate), formatResumeDate(item.endDate)].filter(Boolean).join(' – ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {item.bullets?.length > 0 && (
                        <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5">
                          {item.bullets.map((b, i) => (
                            <li key={i} style={fontCss(fonts.body)}>
                              {b}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        }

        if (effectiveType === 'custom' && cfg.content) {
          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <p style={fontCss(fonts.body)} className="whitespace-pre-line">
                {cfg.content}
              </p>
            </section>
          );
        }

        return null;
      })}
        </div>
      </div>
      </div>
    </div>
  );
}
