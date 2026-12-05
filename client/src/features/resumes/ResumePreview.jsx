import { useEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import { Mail, Phone, MapPin, Globe, Code } from 'lucide-react';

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

const A4_WIDTH_PX = 794; // 210mm at 96dpi
const A4_HEIGHT_PX = 1123; // 297mm at 96dpi

function fontCss(f) {
  if (!f) return {};
  return {
    fontFamily: `'${f.family || 'Inter'}', sans-serif`,
    fontSize: `${f.size || 10}pt`,
    fontWeight: f.weight || '400',
  };
}

export default function ResumePreview({ libraries, onPageCountChange }) {
  const { resume, selectSection } = useEditorStore();
  const { zoom, fitMode, zoomBy, openSection, setComputedScale } = useEditorUIStore();
  const containerRef = useRef(null);
  const pageRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      let nextScale = 1;
      if (fitMode === 'manual') {
        nextScale = zoom / 100;
      } else {
        const availW = Math.max(240, el.clientWidth - 32);
        const availH = Math.max(320, el.clientHeight - 32);
        if (fitMode === 'page') {
          nextScale = Math.max(0.3, Math.min(availW / A4_WIDTH_PX, availH / A4_HEIGHT_PX, 1.5));
        } else {
          nextScale = Math.max(0.3, Math.min(availW / A4_WIDTH_PX, 1.5));
        }
      }
      setScale(nextScale);
      setComputedScale(nextScale);
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitMode, zoom, setComputedScale]);

  useEffect(() => {
    const el = pageRef.current;
    if (!el || !onPageCountChange) return;
    const updatePages = () => {
      const count = Math.max(1, Math.ceil(el.scrollHeight / A4_HEIGHT_PX));
      onPageCountChange(count);
    };
    updatePages();
    const observer = new ResizeObserver(updatePages);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onPageCountChange, resume]);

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
  const margins = theme.margins || { top: 14, right: 16, bottom: 14, left: 16 };
  const fonts = theme.fonts || {};
  const accent = theme.accentColor || '#1e293b';
  const isModern = resume.templateId === 'modern';

  const visibleSections = [...resume.sections]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const headingStyle = {
    ...fontCss(fonts.sectionHeading),
    color: isModern ? accent : '#0f172a',
    borderBottom: isModern ? `2px solid ${accent}` : '1px solid #cbd5e1',
    paddingBottom: '2px',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    breakAfter: 'avoid',
  };

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          width: '210mm',
        }}
      >
        <div
          id="resume-preview-sheet"
          className="bg-white text-slate-900 shadow-lg"
          style={{
            width: '210mm',
            minHeight: '297mm',
            padding: `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
            lineHeight: theme.lineHeight || 1.35,
            ...fontCss(fonts.body),
          }}
        >
      {visibleSections.length === 0 && (
        <div
          data-export-ignore="true"
          className="h-[240mm] flex items-center justify-center text-sm text-slate-400 select-none"
        >
          Add a section to get started
        </div>
      )}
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
          const findVal = (key, label) => {
            if (profile[key]?.trim()) return profile[key].trim();
            const custom = (profile.customFields || []).find(
              (cf) => cf.label?.trim().toLowerCase() === label.toLowerCase() && cf.value?.trim()
            );
            return custom ? custom.value.trim() : '';
          };

          const isOn = (key, defaultOn) =>
            vf[key] !== undefined ? vf[key] : defaultOn;

          const items = [];
          const pushItem = (key, rawVal, label, Icon, isLink = false) => {
            const trimmed = rawVal?.trim();
            if (!trimmed) return;
            const norm = trimmed.toLowerCase();
            if (seen.has(norm)) return;
            seen.add(norm);

            let display = trimmed;
            let href = null;
            if (key === 'email') {
              href = `mailto:${trimmed}`;
            } else if (isLink) {
              href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
              display = linkTextMode === 'short' ? label : trimmed;
            }

            items.push({ key, display, href, Icon });
          };

          if (isOn('email', true)) pushItem('email', profile.email, 'Email', Mail, false);
          if (isOn('phone', true)) pushItem('phone', profile.phone, 'Phone', Phone, false);
          if (isOn('location', true)) pushItem('location', profile.location, 'Location', MapPin, false);
          if (isOn('linkedin', true)) pushItem('linkedin', findVal('linkedin', 'LinkedIn'), 'LinkedIn', LinkedinIcon, true);
          if (isOn('github', true)) pushItem('github', findVal('github', 'GitHub'), 'GitHub', GithubIcon, true);
          if (isOn('portfolio', false)) pushItem('portfolio', findVal('portfolio', 'Portfolio'), 'Portfolio', Globe, true);
          if (isOn('leetcode', false)) pushItem('leetcode', findVal('leetcode', 'LeetCode'), 'LeetCode', Code, true);
          if (isOn('hackerrank', false)) pushItem('hackerrank', findVal('hackerrank', 'HackerRank'), 'HackerRank', Code, true);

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
              {cfg.showName !== false && (
                <div style={{ ...fontCss(fonts.name), color: isModern ? accent : '#0f172a' }}>
                  {profile.fullName || 'Your Name'}
                </div>
              )}
              {cfg.showHeadline !== false && profile.headline?.trim() && (
                <div style={{ ...fontCss(fonts.subHeading), color: '#475569', marginTop: '2px' }}>
                  {profile.headline}
                </div>
              )}
              {items.length > 0 && (
                <div
                  style={{ ...fontCss(fonts.small), color: '#475569', marginTop: '4px' }}
                  className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 ${
                    isLeft ? 'justify-start' : 'justify-center'
                  }`}
                >
                  {items.map((item, idx) => {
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
              )}
            </header>
          );
        }

        const summaryText =
          cfg.summaryOverride?.trim() ||
          summaryMap.get(cfg.summaryId)?.text ||
          '';
        if (effectiveType === 'summary' && summaryText) {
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

        if (effectiveType === 'skills') {
          const selectedGroups = (cfg.skillGroupIds || [])
            .map((id) => skillGroupMap.get(id))
            .filter(Boolean);
          if (selectedGroups.length === 0) return null;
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
                    const visibleSkills = (g.skillIds || []).filter(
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
            .map((id) => expMap.get(id))
            .filter(Boolean);
          if (items.length === 0) return null;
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
            .map((id) => projectMap.get(id))
            .filter(Boolean);
          if (items.length === 0) return null;
          const hiddenDetails = cfg.hiddenDetailsIds || [];

          return (
            <section
              key={sec.id}
              id={`preview-section-${sec.id}`}
              style={{ marginBottom: `${theme.sectionSpacing || 12}px` }}
            >
              <h2 style={headingStyle}>{sec.title}</h2>
              <div className="space-y-2.5">
                {items.map((p) => (
                  <div key={p._id}>
                    <div className="flex justify-between items-baseline gap-2">
                      <div style={fontCss(fonts.subHeading)}>
                        {p.title}
                        {p.techStack?.length > 0 && (
                          <span style={{ ...fontCss(fonts.small), color: '#475569', fontWeight: 400 }}>
                            {' '}
                            ({p.techStack.join(', ')})
                          </span>
                        )}
                      </div>
                      {(p.startDate || p.endDate) && (
                        <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0">
                          {[formatResumeDate(p.startDate), formatResumeDate(p.endDate)].filter(Boolean).join(' – ')}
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
                ))}
              </div>
            </section>
          );
        }

        if (effectiveType === 'education') {
          const items = (cfg.educationIds || [])
            .map((id) => eduMap.get(id))
            .filter(Boolean);
          if (items.length === 0) return null;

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
                        <span style={{ ...fontCss(fonts.small), color: '#475569' }}>
                          {' '}
                          ({ed.grade})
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
            .map((id) => collectionItemMap.get(id))
            .filter(Boolean);
          if (!col || items.length === 0) return null;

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
                  {items.map((item) => (
                    <div key={item._id}>
                      <div className="flex justify-between items-baseline gap-2">
                        <div style={fontCss(fonts.subHeading)}>
                          {item.title}
                          {item.subtitle && (
                            <span style={{ ...fontCss(fonts.body), fontWeight: 400 }}>
                              {' '}
                              — {item.subtitle}
                            </span>
                          )}
                        </div>
                        {(item.startDate || item.endDate) && (
                          <div style={{ ...fontCss(fonts.small), color: '#475569' }} className="shrink-0">
                            {[formatResumeDate(item.startDate), formatResumeDate(item.endDate)].filter(Boolean).join(' – ')}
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
                  ))}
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
  );
}
