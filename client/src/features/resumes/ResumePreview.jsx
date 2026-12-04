import { useEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';

const A4_WIDTH_PX = 794; // 210mm at 96dpi

function fontCss(f) {
  if (!f) return {};
  return {
    fontFamily: `'${f.family || 'Inter'}', sans-serif`,
    fontSize: `${f.size || 10}pt`,
    fontWeight: f.weight || '400',
  };
}

export default function ResumePreview({ libraries }) {
  const { resume, selectedSectionId } = useEditorStore();
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const available = el.clientWidth - 24;
      setScale(Math.min(1, Math.max(0.3, available / A4_WIDTH_PX)));
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

        if (sec.type === 'header') {
          const vf = cfg.visibleFields || {};
          const contacts = [
            vf.email !== false && profile.email,
            vf.phone !== false && profile.phone,
            vf.location !== false && profile.location,
            vf.linkedin !== false && profile.linkedin,
            vf.github !== false && profile.github,
            vf.portfolio !== false && profile.portfolio,
            ...(profile.customFields || [])
              .filter((cf) => cf.value?.trim())
              .map((cf) => (cf.label?.trim() ? `${cf.label}: ${cf.value}` : cf.value)),
          ].filter(Boolean);

          return (
            <header
              key={sec.id}
              id={`preview-section-${sec.id}`}
              className={
                selectedSectionId === sec.id
                  ? 'ring-1 ring-slate-300 rounded print:ring-0'
                  : ''
              }
              style={{
                marginBottom: `${theme.sectionSpacing || 12}px`,
                borderLeft: isModern ? `4px solid ${accent}` : 'none',
                paddingLeft: isModern ? '10px' : '0',
                textAlign: isModern ? 'left' : 'center',
              }}
            >
              <div style={{ ...fontCss(fonts.name), color: isModern ? accent : '#0f172a' }}>
                {profile.fullName || 'Your Name'}
              </div>
              {profile.headline && (
                <div style={{ ...fontCss(fonts.subHeading), color: '#475569', marginTop: '2px' }}>
                  {profile.headline}
                </div>
              )}
              {contacts.length > 0 && (
                <div
                  style={{ ...fontCss(fonts.small), color: '#475569', marginTop: '4px' }}
                  className={`flex flex-wrap gap-x-3 gap-y-0.5 ${
                    isModern ? 'justify-start' : 'justify-center'
                  }`}
                >
                  {contacts.map((c, i) => (
                    <span key={i}>{c}</span>
                  ))}
                </div>
              )}
            </header>
          );
        }

        const summaryText =
          cfg.summaryOverride?.trim() ||
          summaryMap.get(cfg.summaryId)?.text ||
          '';
        if (sec.type === 'summary' && summaryText) {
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

        if (sec.type === 'skills') {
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
                    if (visibleSkills.length === 0) return null;
                    return (
                      <div key={g._id} style={fontCss(fonts.body)}>
                        <span style={fontCss(fonts.subHeading)}>{g.name}: </span>
                        <span>{visibleSkills.map((s) => s.name).join(', ')}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        }

        if (sec.type === 'experience') {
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
                        {[exp.location, `${exp.startDate} – ${exp.current ? 'Present' : exp.endDate}`]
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

        if (sec.type === 'projects') {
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
                          {[p.startDate, p.endDate].filter(Boolean).join(' – ')}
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

        if (sec.type === 'education') {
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
                        {[ed.startDate, ed.endDate].filter(Boolean).join(' – ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (sec.type === 'collection') {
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
                            {[item.startDate, item.endDate].filter(Boolean).join(' – ')}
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

        if (sec.type === 'custom' && cfg.content) {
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
