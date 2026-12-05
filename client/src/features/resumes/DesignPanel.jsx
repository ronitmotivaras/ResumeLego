import { useState } from 'react';
import { X } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import Select from '../../components/Select';
import Switch from '../../components/Switch';
import Slider from '../../components/Slider';
import Stepper from '../../components/Stepper';
import ColorSwatches from '../../components/ColorSwatches';
import ConfirmDialog from '../../components/ConfirmDialog';

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter', style: { fontFamily: 'Inter, sans-serif' } },
  { value: 'Roboto', label: 'Roboto', style: { fontFamily: 'Roboto, sans-serif' } },
  { value: 'Lato', label: 'Lato', style: { fontFamily: 'Lato, sans-serif' } },
  { value: 'Open Sans', label: 'Open Sans', style: { fontFamily: '"Open Sans", sans-serif' } },
  { value: 'Source Sans 3', label: 'Source Sans 3', style: { fontFamily: '"Source Sans 3", sans-serif' } },
  { value: 'Merriweather', label: 'Merriweather', style: { fontFamily: 'Merriweather, serif' } },
  { value: 'Playfair Display', label: 'Playfair Display', style: { fontFamily: '"Playfair Display", serif' } },
  { value: 'Georgia, serif', label: 'Times-like serif', style: { fontFamily: 'Georgia, "Times New Roman", serif' } },
];

const WEIGHT_OPTIONS = [
  { value: 400, label: 'Regular' },
  { value: 500, label: 'Medium' },
  { value: 600, label: 'Semibold' },
  { value: 700, label: 'Bold' },
];

const DEFAULT_FONTS = {
  name: { family: 'Inter', size: 22, weight: 700 },
  sectionHeading: { family: 'Inter', size: 12, weight: 700 },
  subHeading: { family: 'Inter', size: 10.5, weight: 600 },
  body: { family: 'Inter', size: 10, weight: 400 },
  small: { family: 'Inter', size: 9, weight: 400 },
};

const FONT_ROWS = [
  { key: 'name', label: 'Name', min: 8, max: 36 },
  { key: 'sectionHeading', label: 'Section headings', min: 8, max: 18 },
  { key: 'subHeading', label: 'Sub headings', hint: 'project, company', min: 8, max: 18 },
  { key: 'body', label: 'Body text', min: 8, max: 18 },
  { key: 'small', label: 'Small text', hint: 'dates, links', min: 8, max: 18 },
];

const TOPIC_TITLES = {
  template: 'Template and color',
  typography: 'Typography',
  layout: 'Page layout',
  headerStyle: 'Header style',
};

export default function DesignPanel({ topic, onClose }) {
  const { resume, setTemplateId, updateTheme } = useEditorStore();
  const [perElementFont, setPerElementFont] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [separateMargins, setSeparateMargins] = useState(false);

  if (!resume) return null;

  const theme = resume.theme || {};
  const fonts = {
    name: { ...DEFAULT_FONTS.name, ...theme.fonts?.name },
    sectionHeading: { ...DEFAULT_FONTS.sectionHeading, ...theme.fonts?.sectionHeading },
    subHeading: { ...DEFAULT_FONTS.subHeading, ...theme.fonts?.subHeading },
    body: { ...DEFAULT_FONTS.body, ...theme.fonts?.body },
    small: { ...DEFAULT_FONTS.small, ...theme.fonts?.small },
  };

  const margins = {
    top: theme.margins?.top ?? 14,
    right: theme.margins?.right ?? 14,
    bottom: theme.margins?.bottom ?? 14,
    left: theme.margins?.left ?? 14,
  };
  const avgMargin = Math.round((margins.top + margins.right + margins.bottom + margins.left) / 4);

  const headerTheme = {
    layout: theme.header?.layout || 'centered',
    showIcons: theme.header?.showIcons !== false,
    linkText: theme.header?.linkText || 'short',
    separator: theme.header?.separator || '|',
  };

  const updateWholeFont = (family) => {
    const nextFonts = {};
    for (const row of FONT_ROWS) {
      nextFonts[row.key] = { ...fonts[row.key], family };
    }
    updateTheme({ fonts: nextFonts });
  };

  const updateFontRow = (key, patch) => {
    updateTheme({
      fonts: {
        ...fonts,
        [key]: { ...fonts[key], ...patch },
      },
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-medium text-slate-900">
          {TOPIC_TITLES[topic] || 'Design'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 2.1 Template and color */}
      {topic === 'template' && (
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-2">
              Template
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'classic', name: 'Classic' },
                { id: 'modern', name: 'Modern' },
              ].map((tpl) => {
                const selected = (resume.templateId || 'classic') === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`flex flex-col items-center rounded-xl border bg-white p-2.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${
                      selected
                        ? 'border-slate-900 ring-1 ring-slate-900'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Mini page thumbnail */}
                    <div className="w-full aspect-[3/4] rounded-md border border-slate-200 bg-slate-50 p-2 flex flex-col gap-1.5 mb-2">
                      <div
                        className={`h-2 w-3/4 rounded-xs bg-slate-800 ${
                          tpl.id === 'classic' ? 'mx-auto' : ''
                        }`}
                      />
                      <div
                        className={`h-1 w-1/2 rounded-xs bg-slate-300 ${
                          tpl.id === 'classic' ? 'mx-auto' : ''
                        }`}
                      />
                      <div className="mt-1.5 h-0.5 w-full bg-slate-300" />
                      <div className="h-1 w-full rounded-xs bg-slate-200" />
                      <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
                      <div className="mt-1 h-0.5 w-full bg-slate-300" />
                      <div className="h-1 w-full rounded-xs bg-slate-200" />
                      <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
                    </div>
                    <span className="text-xs font-medium text-slate-800">{tpl.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-2">
              Accent color
            </label>
            <ColorSwatches
              value={theme.accentColor || '#1e293b'}
              onChange={(color) => updateTheme({ accentColor: color })}
            />
          </div>
        </div>
      )}

      {/* 2.2 Typography */}
      {topic === 'typography' && (
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Font for the whole resume
            </label>
            <Select
              value={fonts.body.family}
              onChange={updateWholeFont}
              options={FONT_OPTIONS}
              ariaLabel="Font for the whole resume"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-700">
              Use a different font for each element
            </span>
            <Switch
              size="sm"
              checked={perElementFont}
              onChange={setPerElementFont}
              ariaLabel="Use a different font for each element"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {FONT_ROWS.map((row) => {
              const cfg = fonts[row.key];
              return (
                <div key={row.key} className="p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 leading-tight">
                        {row.label}
                      </div>
                      {row.hint && (
                        <div className="text-[11px] text-slate-400 leading-tight">
                          {row.hint}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Stepper
                        value={cfg.size}
                        min={row.min}
                        max={row.max}
                        step={0.5}
                        onChange={(size) => updateFontRow(row.key, { size })}
                        ariaLabel={`${row.label} size`}
                      />
                      <Select
                        size="sm"
                        value={cfg.weight}
                        onChange={(weight) => updateFontRow(row.key, { weight })}
                        options={WEIGHT_OPTIONS}
                        className="w-[86px]"
                        ariaLabel={`${row.label} weight`}
                      />
                    </div>
                  </div>

                  {perElementFont && (
                    <Select
                      size="sm"
                      value={cfg.family}
                      onChange={(family) => updateFontRow(row.key, { family })}
                      options={FONT_OPTIONS}
                      ariaLabel={`${row.label} font`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Sizes are in pt</span>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Reset to defaults
            </button>
          </div>

          <ConfirmDialog
            isOpen={resetConfirmOpen}
            onClose={() => setResetConfirmOpen(false)}
            onConfirm={() => {
              updateTheme({ fonts: structuredClone(DEFAULT_FONTS) });
              setResetConfirmOpen(false);
            }}
            title="Reset typography?"
            message="All font families, sizes, and weights will be restored to their default values."
            confirmLabel="Reset"
            variant="danger"
          />
        </div>
      )}

      {/* 2.3 Page layout */}
      {topic === 'layout' && (
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Page size
            </label>
            <Select
              value={theme.pageSize || 'a4'}
              onChange={(pageSize) => updateTheme({ pageSize })}
              options={[
                { value: 'a4', label: 'A4 (210 x 297 mm)' },
                { value: 'letter', label: 'US Letter (8.5 x 11 in)' },
              ]}
              ariaLabel="Page size"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-slate-500">Margins</label>
              <button
                type="button"
                onClick={() => {
                  if (separateMargins) {
                    updateTheme({
                      margins: { top: avgMargin, right: avgMargin, bottom: avgMargin, left: avgMargin },
                    });
                  }
                  setSeparateMargins((p) => !p);
                }}
                className="text-[11px] text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
              >
                {separateMargins ? 'Use single slider' : 'Set each side separately'}
              </button>
            </div>

            {!separateMargins ? (
              <Slider
                value={avgMargin}
                min={8}
                max={30}
                step={1}
                unit="mm"
                ariaLabel="Margins"
                onChange={(val) =>
                  updateTheme({
                    margins: { top: val, right: val, bottom: val, left: val },
                  })
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'top', label: 'Top' },
                  { key: 'right', label: 'Right' },
                  { key: 'bottom', label: 'Bottom' },
                  { key: 'left', label: 'Left' },
                ].map((side) => (
                  <div key={side.key} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                    <span className="text-xs text-slate-600">{side.label}</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={8}
                        max={30}
                        value={margins[side.key]}
                        onChange={(e) => {
                          const v = Math.min(30, Math.max(8, Number(e.target.value) || 8));
                          updateTheme({ margins: { ...margins, [side.key]: v } });
                        }}
                        className="w-10 text-right text-xs font-medium text-slate-800 focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-400">mm</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Line spacing
            </label>
            <Slider
              value={theme.lineHeight ?? 1.35}
              min={1.0}
              max={1.8}
              step={0.05}
              formatValue={(v) => Number(v).toFixed(2)}
              ariaLabel="Line spacing"
              onChange={(lineHeight) => updateTheme({ lineHeight })}
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Section gap
            </label>
            <Slider
              value={theme.sectionGap ?? 12}
              min={4}
              max={24}
              step={1}
              unit="pt"
              ariaLabel="Section gap"
              onChange={(sectionGap) => updateTheme({ sectionGap })}
            />
          </div>
        </div>
      )}

      {/* 2.4 Header style */}
      {topic === 'headerStyle' && (
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Layout
            </label>
            <div className="grid grid-cols-2 rounded-lg border border-slate-200 bg-white p-0.5">
              {[
                { value: 'centered', label: 'Centered' },
                { value: 'left', label: 'Left' },
              ].map((opt) => {
                const active = headerTheme.layout === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      updateTheme({ header: { ...headerTheme, layout: opt.value } })
                    }
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Show contact icons</span>
            <Switch
              checked={headerTheme.showIcons}
              onChange={(showIcons) =>
                updateTheme({ header: { ...headerTheme, showIcons } })
              }
              ariaLabel="Show contact icons"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Link text
            </label>
            <div className="grid grid-cols-2 rounded-lg border border-slate-200 bg-white p-0.5">
              {[
                { value: 'short', label: 'Short label' },
                { value: 'full', label: 'Full address' },
              ].map((opt) => {
                const active = headerTheme.linkText === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      updateTheme({ header: { ...headerTheme, linkText: opt.value } })
                    }
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!headerTheme.showIcons && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Separator
              </label>
              <Select
                value={headerTheme.separator}
                onChange={(separator) =>
                  updateTheme({ header: { ...headerTheme, separator } })
                }
                options={[
                  { value: '|', label: '|' },
                  { value: '•', label: '•' },
                  { value: ' ', label: 'space' },
                ]}
                ariaLabel="Separator"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
