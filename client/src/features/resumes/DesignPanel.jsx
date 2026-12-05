import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useEditorStore } from '../../store/useEditorStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import {
  LAYOUT_DEFAULTS,
  LAYOUT_PRESETS,
  normalizePageSize,
  getLayoutMargins,
  areMarginsUniform,
  getAverageMargin,
} from './layoutDefaults';
import {
  FONT_OPTIONS,
  DEFAULT_FONT_FAMILY,
  DEFAULT_TEXT_STYLES,
  TEXT_STYLE_ROWS,
  resolveTextColor,
  getWholeResumeFont,
  getContrastRatioAgainstWhite,
} from './typographyDefaults';
import Select from '../../components/Select';
import Switch from '../../components/Switch';
import Slider from '../../components/Slider';
import Stepper from '../../components/Stepper';
import ColorSwatches from '../../components/ColorSwatches';
import SegmentedControl from '../../components/SegmentedControl';
import TextColorPopover from './TextColorPopover';

const TOPIC_TITLES = {
  template: 'Template and color',
  typography: 'Typography',
  layout: 'Page layout',
  headerStyle: 'Header style',
};

function SliderWithNumberInput({
  value,
  min,
  max,
  step = 1,
  decimals = 0,
  unit,
  ariaLabel,
  sliderAriaLabel,
  customLabel,
  onChange,
  onFocusInput,
  onBlurInput,
  onSliderInput,
}) {
  const formatVal = (v) => (decimals > 0 ? Number(v).toFixed(decimals) : String(Math.round(v)));
  const [draft, setDraft] = useState(formatVal(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, focused, decimals]);

  const commitDraft = () => {
    const parsed = Number(draft);
    if (draft.trim() === '' || Number.isNaN(parsed)) {
      setDraft(formatVal(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = Math.round(clamped / step) * step;
    const finalVal = decimals > 0 ? Number(rounded.toFixed(decimals)) : Math.round(rounded);
    setDraft(formatVal(finalVal));
    onChange(finalVal);
  };

  return (
    <div className="flex items-center gap-2.5">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={sliderAriaLabel || ariaLabel}
        onChange={(e) => {
          const val = Number(e.target.value);
          onChange(val);
          onSliderInput?.();
        }}
        className="flex-1 h-1.5 rounded-full bg-slate-200 accent-slate-900 cursor-pointer"
      />
      {customLabel ? (
        <span className="w-16 text-right text-xs text-slate-400">{customLabel}</span>
      ) : (
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
          <input
            type="text"
            inputMode="decimal"
            aria-label={ariaLabel}
            value={draft}
            onFocus={() => {
              setFocused(true);
              onFocusInput?.();
            }}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              const parsed = Number(next);
              if (next.trim() !== '' && !Number.isNaN(parsed) && parsed >= min && parsed <= max) {
                onChange(decimals > 0 ? Number(parsed.toFixed(decimals)) : Math.round(parsed));
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft();
              onBlurInput?.();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                e.currentTarget.blur();
              } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                const delta = e.key === 'ArrowUp' ? step : -step;
                const next = Math.min(max, Math.max(min, value + delta));
                const rounded = Math.round(next / step) * step;
                const finalVal = decimals > 0 ? Number(rounded.toFixed(decimals)) : Math.round(rounded);
                setDraft(formatVal(finalVal));
                onChange(finalVal);
              }
            }}
            className="w-10 text-right text-xs font-medium text-slate-800 focus:outline-none tabular-nums"
          />
          {unit && <span className="text-[11px] text-slate-400">{unit}</span>}
        </div>
      )}
    </div>
  );
}

function MarginBox({ label, ariaLabel, value, disabled, onChange, onFocus, onBlur }) {
  const [draft, setDraft] = useState(String(Math.round(value)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(String(Math.round(value)));
  }, [value, focused]);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    if (draft.trim() === '' || Number.isNaN(parsed)) {
      setDraft(String(Math.round(value)));
      return;
    }
    const clamped = Math.min(40, Math.max(5, parsed));
    onChange?.(clamped);
    setDraft(String(clamped));
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] text-slate-500">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        disabled={disabled}
        value={focused ? draft : String(Math.round(value))}
        onFocus={() => {
          setFocused(true);
          setDraft(String(Math.round(value)));
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          commit();
          onBlur?.();
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            e.currentTarget.blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            onChange?.(Math.min(40, Math.round(value) + 1));
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            onChange?.(Math.max(5, Math.round(value) - 1));
          }
        }}
        className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-medium tabular-nums text-slate-800 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
      />
    </div>
  );
}

export default function DesignPanel({ topic, onClose }) {
  const { resume, setTemplateId, updateTheme } = useEditorStore();
  const initialMargins = getLayoutMargins(resume?.theme);
  const [sameOnAllSides, setSameOnAllSides] = useState(() => areMarginsUniform(initialMargins));

  if (!resume) return null;

  const theme = resume.theme || {};
  const wholeFont = getWholeResumeFont(theme);
  const accentColor = theme.accentColor || '#1e293b';
  const fonts = {
    name: { ...DEFAULT_TEXT_STYLES.name, ...theme.fonts?.name },
    sectionHeading: { ...DEFAULT_TEXT_STYLES.sectionHeading, ...theme.fonts?.sectionHeading },
    subHeading: { ...DEFAULT_TEXT_STYLES.subHeading, ...theme.fonts?.subHeading },
    body: { ...DEFAULT_TEXT_STYLES.body, ...theme.fonts?.body },
    small: { ...DEFAULT_TEXT_STYLES.small, ...theme.fonts?.small },
    link: { ...DEFAULT_TEXT_STYLES.link, ...theme.fonts?.link },
  };

  const margins = getLayoutMargins(theme);
  const avgMargin = getAverageMargin(margins);
  const marginsUniform = areMarginsUniform(margins);
  const pageCount = useEditorUIStore((s) => s.pageCount);
  const setShowMarginGuides = useEditorUIStore((s) => s.setShowMarginGuides);
  const setHoveredTextStyle = useEditorUIStore((s) => s.setHoveredTextStyle);
  const guideTimerRef = useRef(null);

  const triggerMarginGuides = (autoHide = true) => {
    setShowMarginGuides(true);
    if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    if (autoHide) {
      guideTimerRef.current = setTimeout(() => {
        setShowMarginGuides(false);
      }, 1000);
    }
  };

  useEffect(() => {
    return () => {
      if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    };
  }, []);

  const headerTheme = {
    layout: theme.header?.layout || 'centered',
    showIcons: theme.header?.showIcons !== false,
    linkText: theme.header?.linkText || 'short',
    separator: theme.header?.separator || '|',
  };

  const updateWholeFont = (family) => {
    const nextFonts = {};
    for (const row of TEXT_STYLE_ROWS) {
      nextFonts[row.key] = { ...fonts[row.key], family };
    }
    updateTheme({ fontFamily: family, fonts: nextFonts });
  };

  const updateFontRow = (key, patch) => {
    updateTheme({
      fonts: {
        ...fonts,
        [key]: { ...fonts[key], ...patch },
      },
    });
  };

  const resetTypography = () => {
    const prevFontFamily = theme.fontFamily;
    const prevFonts = theme.fonts ? structuredClone(theme.fonts) : undefined;
    const nextFonts = {};
    for (const row of TEXT_STYLE_ROWS) {
      nextFonts[row.key] = { ...DEFAULT_TEXT_STYLES[row.key], family: DEFAULT_FONT_FAMILY };
    }
    updateTheme({ fontFamily: DEFAULT_FONT_FAMILY, fonts: nextFonts });
    toast(
      (t) => (
        <span className="flex items-center gap-3 text-xs">
          <span>Typography reset</span>
          <button
            type="button"
            onClick={() => {
              updateTheme({ fontFamily: prevFontFamily, fonts: prevFonts });
              toast.dismiss(t.id);
            }}
            className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            Undo
          </button>
        </span>
      ),
      { duration: 4000 }
    );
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
              value={wholeFont}
              onChange={updateWholeFont}
              options={FONT_OPTIONS}
              ariaLabel="Font for the whole resume"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              This font is used everywhere in the resume.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Text styles
            </label>
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {TEXT_STYLE_ROWS.map((row) => {
                const cfg = fonts[row.key];
                const isBold = Number(cfg.weight) >= 700;
                const isItalic = Boolean(cfg.italic);
                const resolvedColor = resolveTextColor(cfg.color, accentColor);
                const contrast = getContrastRatioAgainstWhite(resolvedColor);
                const lowContrast = contrast < row.minContrast;

                return (
                  <div
                    key={row.key}
                    onMouseEnter={() => setHoveredTextStyle(row.key)}
                    onMouseLeave={() => setHoveredTextStyle(null)}
                    className="p-2.5 space-y-1.5"
                  >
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
                      <div className="flex items-center gap-1 shrink-0">
                        <Stepper
                          value={cfg.size}
                          min={row.min}
                          max={row.max}
                          step={0.5}
                          onChange={(size) => updateFontRow(row.key, { size })}
                          onFocusInput={() => setHoveredTextStyle(row.key)}
                          onBlurInput={() => setHoveredTextStyle(null)}
                          ariaLabel={`${row.label} size`}
                        />
                        <button
                          type="button"
                          aria-pressed={isBold}
                          aria-label={`${row.label} bold`}
                          onClick={() =>
                            updateFontRow(row.key, { weight: isBold ? 400 : 700 })
                          }
                          onFocus={() => setHoveredTextStyle(row.key)}
                          onBlur={() => setHoveredTextStyle(null)}
                          className={`h-6 w-6 rounded-md border text-xs font-bold transition-colors cursor-pointer ${
                            isBold
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          B
                        </button>
                        <button
                          type="button"
                          aria-pressed={isItalic}
                          aria-label={`${row.label} italic`}
                          onClick={() =>
                            updateFontRow(row.key, { italic: !isItalic })
                          }
                          onFocus={() => setHoveredTextStyle(row.key)}
                          onBlur={() => setHoveredTextStyle(null)}
                          className={`h-6 w-6 rounded-md border text-xs italic font-serif transition-colors cursor-pointer ${
                            isItalic
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          I
                        </button>
                        <TextColorPopover
                          value={cfg.color}
                          accentColor={accentColor}
                          label={row.label}
                          onChange={(color) => updateFontRow(row.key, { color })}
                          onFocusRow={() => setHoveredTextStyle(row.key)}
                          onBlurRow={() => setHoveredTextStyle(null)}
                        />
                      </div>
                    </div>

                    {lowContrast && (
                      <p className="text-[11px] text-amber-600">
                        Low contrast. This may be hard to read on paper.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Sizes are in pt</span>
            <button
              type="button"
              onClick={resetTypography}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Reset to defaults
            </button>
          </div>
        </div>
      )}

      {/* 2.3 Page layout */}
      {topic === 'layout' && (() => {
        const currentLineHeight = theme.lineHeight ?? LAYOUT_DEFAULTS.lineHeight;
        const currentSectionGap = theme.sectionGap ?? LAYOUT_DEFAULTS.sectionGap;
        const activePreset = LAYOUT_PRESETS.find(
          (p) =>
            marginsUniform &&
            margins.top === p.margins &&
            Math.abs(currentLineHeight - p.lineHeight) < 0.001 &&
            currentSectionGap === p.sectionGap
        );

        const handlePresetKeyDown = (e, idx) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            const next = LAYOUT_PRESETS[(idx + 1) % LAYOUT_PRESETS.length];
            updateTheme({
              margins: { top: next.margins, right: next.margins, bottom: next.margins, left: next.margins },
              lineHeight: next.lineHeight,
              sectionGap: next.sectionGap,
            });
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = LAYOUT_PRESETS[(idx - 1 + LAYOUT_PRESETS.length) % LAYOUT_PRESETS.length];
            updateTheme({
              margins: { top: prev.margins, right: prev.margins, bottom: prev.margins, left: prev.margins },
              lineHeight: prev.lineHeight,
              sectionGap: prev.sectionGap,
            });
          }
        };

        const handleResetLayout = () => {
          const prevTheme = {
            pageSize: theme.pageSize,
            margins: theme.margins,
            lineHeight: theme.lineHeight,
            sectionGap: theme.sectionGap,
          };
          updateTheme({
            pageSize: LAYOUT_DEFAULTS.pageSize,
            margins: { ...LAYOUT_DEFAULTS.margins },
            lineHeight: LAYOUT_DEFAULTS.lineHeight,
            sectionGap: LAYOUT_DEFAULTS.sectionGap,
          });
          setSeparateMargins(false);
          toast((t) => (
            <div className="flex items-center gap-3 text-sm">
              <span>Layout reset</span>
              <button
                type="button"
                onClick={() => {
                  updateTheme(prevTheme);
                  toast.dismiss(t.id);
                }}
                className="font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Undo
              </button>
            </div>
          ), { position: 'bottom-center' });
        };

        return (
          <div className="space-y-5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Page size
              </label>
              <Select
                value={normalizePageSize(theme.pageSize)}
                onChange={(pageSize) => updateTheme({ pageSize })}
                options={[
                  { value: 'A4', label: 'A4 · 210 × 297 mm' },
                ]}
                ariaLabel="Page size"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-slate-500">Margins</label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-600">Same on all sides</span>
                  <Switch
                    size="sm"
                    checked={sameOnAllSides}
                    ariaLabel="Same on all sides"
                    onChange={(next) => {
                      if (next && !marginsUniform) {
                        const prevMargins = { ...margins };
                        const topVal = margins.top;
                        updateTheme({
                          margins: { top: topVal, right: topVal, bottom: topVal, left: topVal },
                        });
                        toast(
                          (t) => (
                            <span className="flex items-center gap-3 text-xs">
                              <span>Margins set to {topVal} mm on all sides</span>
                              <button
                                type="button"
                                onClick={() => {
                                  updateTheme({ margins: prevMargins });
                                  setSameOnAllSides(false);
                                  toast.dismiss(t.id);
                                }}
                                className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                              >
                                Undo
                              </button>
                            </span>
                          ),
                          { duration: 4000 }
                        );
                      }
                      setSameOnAllSides(next);
                    }}
                  />
                </div>
              </div>

              {sameOnAllSides && (
                <SliderWithNumberInput
                  value={avgMargin}
                  min={5}
                  max={40}
                  step={1}
                  unit="mm"
                  ariaLabel="Margins in millimeters"
                  sliderAriaLabel="Margins"
                  onChange={(val) =>
                    updateTheme({
                      margins: { top: val, right: val, bottom: val, left: val },
                    })
                  }
                  onSliderInput={() => triggerMarginGuides(true)}
                  onFocusInput={() => triggerMarginGuides(false)}
                  onBlurInput={() => setShowMarginGuides(false)}
                />
              )}

              <div className={`grid grid-cols-3 items-center gap-2 pt-1 ${sameOnAllSides ? 'opacity-55' : ''}`}>
                <div />
                <MarginBox
                  label="Top (mm)"
                  ariaLabel="Top margin in millimeters"
                  value={margins.top}
                  disabled={sameOnAllSides}
                  onFocus={() => triggerMarginGuides(false)}
                  onBlur={() => setShowMarginGuides(false)}
                  onChange={(v) => updateTheme({ margins: { ...margins, top: v } })}
                />
                <div />

                <MarginBox
                  label="Left (mm)"
                  ariaLabel="Left margin in millimeters"
                  value={margins.left}
                  disabled={sameOnAllSides}
                  onFocus={() => triggerMarginGuides(false)}
                  onBlur={() => setShowMarginGuides(false)}
                  onChange={(v) => updateTheme({ margins: { ...margins, left: v } })}
                />

                <div className="flex justify-center">
                  <div
                    className="relative h-[128px] w-[96px] rounded border border-slate-300 bg-white shadow-2xs"
                    aria-hidden="true"
                  >
                    <div
                      className="absolute border border-dashed border-blue-500/80"
                      style={{
                        top: `${Math.round(margins.top * 0.457 * 10) / 10}px`,
                        right: `${Math.round(margins.right * 0.457 * 10) / 10}px`,
                        bottom: `${Math.round(margins.bottom * 0.457 * 10) / 10}px`,
                        left: `${Math.round(margins.left * 0.457 * 10) / 10}px`,
                      }}
                    />
                  </div>
                </div>

                <MarginBox
                  label="Right (mm)"
                  ariaLabel="Right margin in millimeters"
                  value={margins.right}
                  disabled={sameOnAllSides}
                  onFocus={() => triggerMarginGuides(false)}
                  onBlur={() => setShowMarginGuides(false)}
                  onChange={(v) => updateTheme({ margins: { ...margins, right: v } })}
                />

                <div />
                <MarginBox
                  label="Bottom (mm)"
                  ariaLabel="Bottom margin in millimeters"
                  value={margins.bottom}
                  disabled={sameOnAllSides}
                  onFocus={() => triggerMarginGuides(false)}
                  onBlur={() => setShowMarginGuides(false)}
                  onChange={(v) => updateTheme({ margins: { ...margins, bottom: v } })}
                />
                <div />
              </div>

              <p className="text-[11px] text-slate-400">
                Printers may cut text that is closer than 5 mm to the page edge.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-500">
                Line spacing
              </label>
              <SliderWithNumberInput
                value={currentLineHeight}
                min={1.0}
                max={2.0}
                step={0.05}
                decimals={2}
                unit="×"
                ariaLabel="Line spacing multiplier"
                sliderAriaLabel="Line spacing"
                onChange={(lineHeight) => updateTheme({ lineHeight })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-500">
                Section gap
              </label>
              <SliderWithNumberInput
                value={currentSectionGap}
                min={0}
                max={30}
                step={1}
                unit="pt"
                ariaLabel="Section gap in points"
                sliderAriaLabel="Section gap"
                onChange={(sectionGap) => updateTheme({ sectionGap })}
              />
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleResetLayout}
                className="text-[11px] text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
              >
                Reset to defaults
              </button>
            </div>
          </div>
        );
      })()}

      {/* 2.4 Header style */}
      {topic === 'headerStyle' && (
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
              Layout
            </label>
            <SegmentedControl
              ariaLabel="Header layout"
              value={headerTheme.layout}
              options={[
                { value: 'centered', label: 'Centered' },
                { value: 'left', label: 'Left' },
              ]}
              onChange={(layout) =>
                updateTheme({ header: { ...headerTheme, layout } })
              }
            />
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
            <SegmentedControl
              ariaLabel="Link text"
              value={headerTheme.linkText}
              options={[
                { value: 'short', label: 'Short label' },
                { value: 'full', label: 'Full address' },
              ]}
              onChange={(linkText) =>
                updateTheme({ header: { ...headerTheme, linkText } })
              }
            />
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
