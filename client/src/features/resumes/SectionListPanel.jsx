import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Plus,
  Trash2,
  Palette,
  Type,
  Ruler,
  PanelTop,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useEditorStore } from '../../store/useEditorStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import SortableList from '../../components/SortableList';
import DragHandle from '../../components/DragHandle';
import ContextMenu from '../../components/ContextMenu';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatLayoutSummary } from './layoutDefaults';
import {
  resolveSectionType,
  resolveSectionTitle,
  resolveSectionItems,
} from '../../utils/sectionResolver';
import { STARTER_META, formatCount } from '../../constants/starterCollections';

function getSectionStyle(sec, collections) {
  const effectiveType = resolveSectionType(sec, collections);
  if (effectiveType === 'collection') {
    const title = resolveSectionTitle(sec, collections).toLowerCase();
    if (title.includes('certif')) return STARTER_META.certifications;
    if (title.includes('achiev')) return STARTER_META.achievements;
    return STARTER_META.collection;
  }
  return STARTER_META[effectiveType] || STARTER_META.custom;
}

const DEFAULT_HEADER_KEYS = ['email', 'phone', 'location', 'linkedin', 'github'];

function countResolvedItems(ids, localItems, libraryItems, librariesLoaded) {
  const localIds = new Set((localItems || []).map((i) => String(i.id)));
  const libraryIds = new Set((libraryItems || []).map((i) => String(i._id)));
  const unique = new Set();
  for (const id of ids || []) {
    const sid = String(id);
    if (!librariesLoaded || localIds.has(sid) || libraryIds.has(sid)) {
      unique.add(sid);
    }
  }
  return unique.size;
}

function getSectionSummary(sec, collections, libraries) {
  const effectiveType = resolveSectionType(sec, collections);
  const cfg = sec.config || {};
  const librariesLoaded = Boolean(libraries);
  const libraryItems = librariesLoaded ? resolveSectionItems(sec, libraries) : [];
  switch (effectiveType) {
    case 'header': {
      const vf = cfg.visibleFields || {};
      const standardCount = DEFAULT_HEADER_KEYS.filter((k) => vf[k] !== false).length;
      const extraCount = Object.entries(vf).filter(
        ([k, v]) => !DEFAULT_HEADER_KEYS.includes(k) && v === true
      ).length;
      const total = standardCount + extraCount;
      return total === 0 ? 'Nothing selected' : formatCount(total, 'field', 'fields');
    }
    case 'summary':
      return cfg.summaryId || (cfg.localItems?.length || 0) > 0
        ? '1 summary'
        : 'Nothing selected';
    case 'skills': {
      const n = countResolvedItems(cfg.skillGroupIds, cfg.localItems, libraryItems, librariesLoaded);
      return n === 0 ? 'Nothing selected' : formatCount(n, 'group', 'groups');
    }
    case 'projects': {
      const n = countResolvedItems(cfg.projectIds || cfg.itemIds, cfg.localItems, libraryItems, librariesLoaded);
      return n === 0 ? 'Nothing selected' : formatCount(n, 'project', 'projects');
    }
    case 'experience': {
      const n = countResolvedItems(cfg.experienceIds || cfg.itemIds, cfg.localItems, libraryItems, librariesLoaded);
      return n === 0 ? 'Nothing selected' : formatCount(n, 'entry', 'entries');
    }
    case 'education': {
      const n = countResolvedItems(cfg.educationIds || cfg.itemIds, cfg.localItems, libraryItems, librariesLoaded);
      return n === 0 ? 'Nothing selected' : formatCount(n, 'entry', 'entries');
    }
    case 'collection': {
      const n = countResolvedItems(cfg.itemIds, cfg.localItems, libraryItems, librariesLoaded);
      return n === 0 ? 'Nothing selected' : formatCount(n, 'item', 'items');
    }
    case 'custom':
      return cfg.content?.trim() ? 'Custom text' : 'Nothing selected';
    default:
      return '';
  }
}

export default function SectionListPanel({
  onSelectSection,
  collections = [],
  libraries,
  collapsed = false,
}) {
  const {
    resume,
    selectSection,
    reorderSections,
    addSection,
    addCollectionSection,
    deleteSection,
    restoreSection,
  } = useEditorStore();
  const {
    openSectionId,
    openDesignTopic,
    toggleSection,
    openSection,
    closeSection,
    toggleDesign,
    setSidebarOpen,
  } = useEditorUIStore();
  const [railAddOpen, setRailAddOpen] = useState(false);
  const railAddRef = useRef(null);
  const [contextMenu, setContextMenu] = useState(null); // { section, x, y }
  const [removeTarget, setRemoveTarget] = useState(null);
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = localStorage.getItem('editorSidebarGroup');
      if (saved === 'inResume' || saved === 'add' || saved === 'design') {
        return { inResume: saved === 'inResume', add: saved === 'add', design: saved === 'design' };
      }
      if (saved === 'none') {
        return { inResume: false, add: false, design: false };
      }
      if (saved && saved.startsWith('{')) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return { inResume: true, add: false, design: false };
  });

  const saveGroups = (next) => {
    try {
      localStorage.setItem('editorSidebarGroup', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const setGroup = (group) => {
    const next = {
      inResume: group === 'inResume',
      add: group === 'add',
      design: group === 'design',
    };
    setOpenGroups(next);
    saveGroups(next);
  };

  const ensureGroupOpen = (group) => {
    setOpenGroups((prev) => {
      if (prev[group]) return prev;
      const next = { ...prev, [group]: true };
      saveGroups(next);
      return next;
    });
  };

  const toggleGroup = (group) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [group]: !prev[group] };
      saveGroups(next);
      return next;
    });
  };
  const [hintSeen, setHintSeen] = useState(() => {
    try {
      return localStorage.getItem('hintSectionMenuSeen') === 'true';
    } catch {
      return false;
    }
  });
  const longPressTimerRef = useRef(null);
  const lastMenuRowRef = useRef(null);

  const markHintSeen = () => {
    if (hintSeen) return;
    setHintSeen(true);
    try {
      localStorage.setItem('hintSectionMenuSeen', 'true');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!railAddOpen) return;
    const onOutside = (e) => {
      if (railAddRef.current && !railAddRef.current.contains(e.target)) {
        setRailAddOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [railAddOpen]);

  if (!resume) return null;

  const sections = [...resume.sections].sort((a, b) => a.order - b.order);
  const existingTypes = new Set(sections.map((s) => s.type));
  const existingCollectionIds = new Set(
    sections.map((s) => s.collectionId).filter(Boolean)
  );

  const handleToggle = (id) => {
    selectSection(id);
    toggleSection(id);
    if (onSelectSection) onSelectSection(id);
  };

  const BUILTIN_MAP = {
    summary: 'summary',
    skills: 'skills',
    projects: 'projects',
    experience: 'experience',
    education: 'education',
  };

  const addableItems = [];
  if (!existingTypes.has('header')) {
    addableItems.push({
      key: 'header',
      sortKey: 'header',
      label: 'Header',
      style: STARTER_META.header,
      onAdd: () => {
        addSection('header');
        selectSection(null);
      },
    });
  }

  for (const col of collections) {
    if (col.templateType === 'summary' || col.starterKey === 'summary' || col.systemKey === 'summary') {
      continue;
    }
    const builtInType = col.systemKey ? BUILTIN_MAP[col.systemKey] : null;
    if (builtInType) {
      if (!existingTypes.has(builtInType)) {
        addableItems.push({
          key: builtInType,
          sortKey: builtInType,
          label: col.name,
          style: STARTER_META[builtInType] || STARTER_META.collection,
          onAdd: () => {
            addSection(builtInType);
            selectSection(null);
          },
        });
      }
    } else if (!existingCollectionIds.has(col._id)) {
      addableItems.push({
        key: col._id,
        sortKey: col.starterKey || col.templateType || col.name?.toLowerCase(),
        label: col.name,
        style: getSectionStyle({ type: 'collection', title: col.name }, collections),
        onAdd: () => {
          addCollectionSection(col);
          selectSection(null);
        },
      });
    }
  }

  const ADDABLE_ORDER = ['header', 'education', 'skills', 'projects', 'experience', 'certifications', 'achievements'];
  addableItems.sort((a, b) => {
    const idxA = ADDABLE_ORDER.indexOf(a.sortKey);
    const idxB = ADDABLE_ORDER.indexOf(b.sortKey);
    const rankA = idxA === -1 ? ADDABLE_ORDER.length : idxA;
    const rankB = idxB === -1 ? ADDABLE_ORDER.length : idxB;
    return rankA - rankB;
  });

  // Collapsed 52px Icon Rail
  if (collapsed) {
    return (
      <div className="flex flex-col items-center h-full w-[52px] bg-white overflow-hidden whitespace-nowrap select-none">
        <div className="py-3 border-b border-slate-200 w-full flex justify-center shrink-0">
          <Link
            to="/"
            title="Back to resumes"
            aria-label="Back to resumes"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-2.5 space-y-2 w-full flex flex-col items-center" ref={railAddRef}>
          {sections.map((sec) => {
            const style = getSectionStyle(sec, collections);
            const Icon = style.icon;
            const title = resolveSectionTitle(sec, collections);
            const summary = getSectionSummary(sec, collections, libraries);
            const isOpen = openSectionId === sec.id;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleToggle(sec.id)}
                title={`${title} — ${summary}`}
                aria-label={`Open settings for ${title}`}
                aria-expanded={isOpen}
                className={`h-[30px] w-[30px] rounded-lg ${style.bg} ${style.text} flex items-center justify-center shrink-0 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-900 ${isOpen ? 'ring-2 ring-slate-900 ring-offset-1' : 'hover:opacity-85'
                  }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setRailAddOpen((prev) => !prev)}
            title="Add a section"
            aria-label="Add a section"
            aria-expanded={railAddOpen}
            className="h-[30px] w-[30px] rounded-lg border border-dashed border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="py-2.5 border-t border-slate-200 w-full flex flex-col items-center gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={() => {
              setGroup('design');
              setSidebarOpen(true);
            }}
            title="Design"
            aria-label="Open Design"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <Palette className="h-4 w-4" />
          </button>

          {railAddOpen && (
            <div className="fixed left-[60px] bottom-3 z-50 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Add a section
              </div>
              {addableItems.map((item) => {
                const Icon = item.style.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      item.onAdd();
                      setRailAddOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <span className={`h-5 w-5 rounded ${item.style.bg} ${item.style.text} flex items-center justify-center shrink-0`}>
                      <Icon className="h-3 w-3" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              <div className="my-1 border-t border-slate-100" />
              {collections.length === 0 && (
                <p className="px-2 py-2 text-xs text-slate-500">
                  Create a collection in your Library to add more sections.{' '}
                  <Link to="/library" className="font-medium text-slate-900 underline hover:text-slate-700">
                    Go to Library
                  </Link>
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  addSection('custom');
                  selectSection(null);
                  ensureGroupOpen('inResume');
                  const nextId = useEditorStore.getState().selectedSectionId;
                  if (nextId) openSection(nextId);
                  setRailAddOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-slate-400" />
                <span>Custom section</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Top back link */}
      <div className="px-3 py-3 border-b border-slate-200 shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to resumes
        </Link>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3">
        {sections.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggleGroup('inResume')}
              className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-md hover:bg-slate-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                {openGroups.inResume ? (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                In this resume
              </span>
              {!openGroups.inResume && (
                <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full tabular-nums">
                  {sections.length}
                </span>
              )}
            </button>
            {openGroups.inResume && (
              <div className="mt-1">
                {sections.length === 0 ? (
                  <p className="px-2 py-1.5 text-xs text-slate-400">No sections yet</p>
                ) : (
                  <>
                  <SortableList
                  items={sections}
                  getId={(sec) => sec.id}
                  onReorder={reorderSections}
                  itemLabel="section"
                  className="space-y-1"
                  renderItem={(sec, { dragHandleProps }) => {
                    const isOpen = openSectionId === sec.id;
                    const isContextTarget = contextMenu?.section?.id === sec.id;
                    const style = getSectionStyle(sec, collections);
                    const Icon = style.icon;
                    const title = resolveSectionTitle(sec, collections);
                    const summary = getSectionSummary(sec, collections, libraries);

                    const openRowMenu = (x, y, el) => {
                      lastMenuRowRef.current = el;
                      markHintSeen();
                      setContextMenu({ section: sec, x, y });
                    };

                    return (
                      <div
                        role="button"
                        tabIndex={0}
                        title="Right-click to remove"
                        onClick={() => handleToggle(sec.id)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          openRowMenu(e.clientX, e.clientY, e.currentTarget);
                        }}
                        onTouchStart={(e) => {
                          const touch = e.touches[0];
                          const target = e.currentTarget;
                          longPressTimerRef.current = setTimeout(() => {
                            openRowMenu(touch.clientX, touch.clientY, target);
                          }, 500);
                        }}
                        onTouchEnd={() => clearTimeout(longPressTimerRef.current)}
                        onTouchMove={() => clearTimeout(longPressTimerRef.current)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggle(sec.id);
                          } else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            openRowMenu(rect.left + 24, rect.bottom, e.currentTarget);
                          } else if (e.key === 'Delete') {
                            e.preventDefault();
                            markHintSeen();
                            setRemoveTarget(sec);
                          }
                        }}
                        className={`group flex items-center gap-2 min-h-[44px] px-1.5 py-1.5 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${isOpen || isContextTarget
                          ? 'bg-slate-100 ring-1 ring-slate-300'
                          : 'hover:bg-slate-50'
                          }`}
                      >
                        <DragHandle
                          {...dragHandleProps}
                          aria-label={`Reorder ${title}`}
                          className={
                            isOpen
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                          }
                        />

                        <div
                          className={`h-[22px] w-[22px] rounded-md ${style.bg} ${style.text} flex items-center justify-center shrink-0`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-[13px] font-medium text-slate-900 truncate leading-tight">
                            {title}
                          </div>
                          <div className="text-[12px] text-slate-500 truncate leading-tight mt-0.5">
                            {summary}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggle(sec.id);
                          }}
                          aria-label={isOpen ? 'Close settings' : `Open settings for ${title}`}
                          aria-expanded={isOpen}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 shrink-0 cursor-pointer"
                        >
                          {isOpen ? (
                            <ChevronLeft className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    );
                  }}
                />
                {!hintSeen && (
                  <p className="px-1.5 pt-2 text-[11px] text-slate-400">
                    Right-click a section to remove it.
                  </p>
                )}
                </>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => toggleGroup('add')}
            className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-md hover:bg-slate-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              {openGroups.add ? (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              )}
              Add a section
            </span>
            {!openGroups.add && addableItems.length > 0 && (
              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full tabular-nums">
                {addableItems.length}
              </span>
            )}
          </button>
          {openGroups.add && (
            <div className="mt-1 space-y-1">
              {sections.length === 0 && (
                <p className="px-1.5 pb-2 text-[12px] text-slate-500">
                  Pick what you need. Added sections move to the top.
                </p>
              )}
              {addableItems.map((item) => {
                const Icon = item.style.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      item.onAdd();
                      selectSection(null);
                      if (onSelectSection) onSelectSection(null);
                      ensureGroupOpen('inResume');
                    }}
                    className="w-full flex items-center gap-2.5 min-h-[44px] px-2 py-1.5 rounded-lg text-left hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 transition-colors cursor-pointer"
                  >
                    <div
                      className={`h-[22px] w-[22px] rounded-md ${item.style.bg} ${item.style.text} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="flex-1 text-[13px] font-medium text-slate-700 truncate">
                      {item.label}
                    </span>
                    <Plus className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
              {collections.length === 0 && (
                <p className="px-2 py-2 text-xs text-slate-500">
                  Create a collection in your Library to add more sections.{' '}
                  <Link to="/library" className="font-medium text-slate-900 underline hover:text-slate-700">
                    Go to Library
                  </Link>
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  addSection('custom');
                  selectSection(null);
                  ensureGroupOpen('inResume');
                  const nextId = useEditorStore.getState().selectedSectionId;
                  if (nextId) openSection(nextId);
                  if (onSelectSection) onSelectSection(nextId);
                }}
                className="w-full flex items-center justify-center gap-1.5 min-h-[40px] mt-1 rounded-lg border border-dashed border-slate-300 text-[13px] font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Custom section
              </button>
            </div>
          )}
        </div>

        {/* Design Accordion */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup('design')}
            className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-md hover:bg-slate-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              {openGroups.design ? (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              )}
              Design
            </span>
          </button>
          {openGroups.design && (
            <div className="mt-1 space-y-1">
              {[
                {
                  key: 'typography',
                  label: 'Typography',
                  icon: Type,
                  bg: 'bg-sky-50',
                  text: 'text-sky-600',
                  summary: `${resume.theme?.fonts?.body?.family || 'Inter'}, ${resume.theme?.fonts?.body?.size || 10} pt`,
                },
                {
                  key: 'layout',
                  label: 'Page layout',
                  icon: Ruler,
                  bg: 'bg-emerald-50',
                  text: 'text-emerald-600',
                  summary: formatLayoutSummary(resume.theme),
                },
                {
                  key: 'headerStyle',
                  label: 'Header style',
                  icon: PanelTop,
                  bg: 'bg-amber-50',
                  text: 'text-amber-600',
                  summary: resume.theme?.header?.layout === 'left' ? 'Left' : 'Centered',
                },
              ].map((item) => {
                const Icon = item.icon;
                const isOpen = openDesignTopic === item.key;
                return (
                  <div
                    key={item.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleDesign(item.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleDesign(item.key);
                      }
                    }}
                    className={`group flex items-center gap-2 min-h-[44px] px-2 py-1.5 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${isOpen ? 'bg-slate-100 ring-1 ring-slate-300' : 'hover:bg-slate-50'
                      }`}
                  >
                    <div
                      className={`h-[22px] w-[22px] rounded-md ${item.bg} ${item.text} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-slate-900 truncate leading-tight">
                        {item.label}
                      </div>
                      <div className="text-[12px] text-slate-500 truncate leading-tight mt-0.5">
                        {item.summary}
                      </div>
                    </div>
                    <span className="p-1 rounded-md text-slate-400 shrink-0">
                      {isOpen ? (
                        <ChevronLeft className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ContextMenu
        isOpen={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        onClose={() => {
          setContextMenu(null);
          lastMenuRowRef.current?.focus();
        }}
        items={
          contextMenu
            ? [
              {
                label: 'Remove section',
                icon: Trash2,
                danger: true,
                onClick: () => setRemoveTarget(contextMenu.section),
              },
            ]
            : []
        }
      />

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove section?"
        message={
          removeTarget && resolveSectionType(removeTarget, collections) === 'header'
            ? 'Header will be removed from this resume. Your personal details are not affected.'
            : `${removeTarget ? resolveSectionTitle(removeTarget, collections) : 'Section'} will be removed from this resume. Your library data is not affected.`
        }
        confirmLabel="Remove"
        onConfirm={() => {
          if (!removeTarget) return;
          const targetSec = removeTarget;
          const targetTitle = resolveSectionTitle(targetSec, collections);
          const idx = sections.findIndex((s) => s.id === targetSec.id);
          if (openSectionId === targetSec.id) closeSection();
          deleteSection(targetSec.id);
          setRemoveTarget(null);
          markHintSeen();
          toast(
            (t) => (
              <div className="flex items-center gap-3 text-sm">
                <span>{targetTitle} removed</span>
                <button
                  type="button"
                  onClick={() => {
                    restoreSection(targetSec, idx);
                    toast.dismiss(t.id);
                  }}
                  className="font-semibold text-slate-900 underline cursor-pointer"
                >
                  Undo
                </button>
              </div>
            ),
            { duration: 6000, position: 'bottom-center' }
          );
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
