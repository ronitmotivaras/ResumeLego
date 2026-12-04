import { useEditorStore } from '../../store/useEditorStore';

const GOOGLE_FONTS = [
  'Inter',
  'Roboto',
  'Lato',
  'Open Sans',
  'Merriweather',
  'Source Sans 3',
  'Playfair Display',
];

const FONT_ELEMENTS = [
  { key: 'name', label: 'Name' },
  { key: 'sectionHeading', label: 'Section Headings' },
  { key: 'subHeading', label: 'Sub Headings' },
  { key: 'body', label: 'Body Text' },
  { key: 'small', label: 'Small Text (Dates/Links)' },
];

export default function DesignPanel() {
  const { resume, setTemplateId, updateTheme } = useEditorStore();
  if (!resume) return null;

  const theme = resume.theme || {};
  const margins = theme.margins || { top: 14, right: 16, bottom: 14, left: 16 };
  const fonts = theme.fonts || {};

  const updateFont = (elementKey, patch) => {
    updateTheme({
      fonts: {
        ...fonts,
        [elementKey]: { ...(fonts[elementKey] || {}), ...patch },
      },
    });
  };

  const updateMargin = (side, val) => {
    updateTheme({
      margins: { ...margins, [side]: Number(val) },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Template
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {['classic', 'modern'].map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => setTemplateId(tpl)}
              className={`px-3 py-2 rounded-lg border text-sm font-medium capitalize cursor-pointer ${
                resume.templateId === tpl
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tpl}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Accent Color
        </h3>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={theme.accentColor || '#1e293b'}
            onChange={(e) => updateTheme({ accentColor: e.target.value })}
            className="h-9 w-12 rounded border border-slate-300 cursor-pointer"
          />
          <span className="text-xs font-mono text-slate-600">
            {theme.accentColor || '#1e293b'}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Spacing &amp; Margins (mm)
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {['top', 'right', 'bottom', 'left'].map((side) => (
            <label key={side} className="space-y-1">
              <span className="capitalize text-slate-600">{side}</span>
              <input
                type="number"
                min={5}
                max={30}
                value={margins[side] ?? 14}
                onChange={(e) => updateMargin(side, e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
              />
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-slate-600">Line Height</span>
            <input
              type="number"
              step={0.05}
              min={1}
              max={2}
              value={theme.lineHeight ?? 1.35}
              onChange={(e) =>
                updateTheme({ lineHeight: Number(e.target.value) })
              }
              className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-600">Section Gap (px)</span>
            <input
              type="number"
              min={4}
              max={32}
              value={theme.sectionSpacing ?? 12}
              onChange={(e) =>
                updateTheme({ sectionSpacing: Number(e.target.value) })
              }
              className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
            />
          </label>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Typography
        </h3>
        {FONT_ELEMENTS.map(({ key, label }) => {
          const f = fonts[key] || { family: 'Inter', size: 10, weight: '400' };
          return (
            <div
              key={key}
              className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-2"
            >
              <div className="text-xs font-medium text-slate-800">{label}</div>
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={f.family}
                  onChange={(e) => updateFont(key, { family: e.target.value })}
                  className="col-span-3 rounded border border-slate-300 px-2 py-1 text-xs"
                >
                  {GOOGLE_FONTS.map((gf) => (
                    <option key={gf} value={gf}>
                      {gf}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={7}
                  max={36}
                  step={0.5}
                  value={f.size}
                  onChange={(e) =>
                    updateFont(key, { size: Number(e.target.value) })
                  }
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                  title="Font size (pt)"
                />
                <select
                  value={f.weight}
                  onChange={(e) => updateFont(key, { weight: e.target.value })}
                  className="col-span-2 rounded border border-slate-300 px-2 py-1 text-xs"
                >
                  <option value="400">Regular (400)</option>
                  <option value="500">Medium (500)</option>
                  <option value="600">Semibold (600)</option>
                  <option value="700">Bold (700)</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
