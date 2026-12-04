import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Pencil,
  Check,
  IdCard,
  AlignLeft,
  Wrench,
  FolderGit2,
  Briefcase,
  GraduationCap,
  FilePlus,
} from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import Button from '../../components/Button';
import ConfirmDialog from '../../components/ConfirmDialog';

const SECTION_TYPES = [
  { type: 'header', label: 'Header', icon: IdCard },
  { type: 'summary', label: 'Summary', icon: AlignLeft },
  { type: 'skills', label: 'Skills', icon: Wrench },
  { type: 'projects', label: 'Projects', icon: FolderGit2 },
  { type: 'experience', label: 'Experience', icon: Briefcase },
  { type: 'education', label: 'Education', icon: GraduationCap },
  { type: 'custom', label: 'Custom section', icon: FilePlus },
];

const SECTION_ICONS = Object.fromEntries(
  SECTION_TYPES.map((s) => [s.type, s.icon])
);

export default function SectionListPanel({ onSelectSection, collections = [] }) {
  const {
    resume,
    selectedSectionId,
    selectSection,
    moveSection,
    toggleSectionVisibility,
    renameSection,
    addSection,
    addCollectionSection,
    deleteSection,
  } = useEditorStore();

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!resume) return null;

  const sections = [...resume.sections].sort((a, b) => a.order - b.order);
  const existingTypes = new Set(sections.map((s) => s.type));
  const existingCollectionIds = new Set(
    sections.map((s) => s.collectionId).filter(Boolean)
  );

  const handleSelect = (id) => {
    selectSection(id);
    if (onSelectSection) onSelectSection(id);
  };

  const handleAdd = (type) => {
    addSection(type);
    setMenuOpen(false);
  };

  const startRename = (sec, e) => {
    e.stopPropagation();
    setEditingId(sec.id);
    setEditTitle(sec.title);
  };

  const saveRename = (id, e) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      renameSection(id, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col h-full">
      <Link
        to="/"
        className="flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1.5 mb-3 rounded-lg hover:bg-slate-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to resumes
      </Link>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-2">
        Sections
      </div>

      {sections.length === 0 ? (
        <div className="flex-1 overflow-y-auto px-2 py-4 text-center space-y-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Your resume is empty
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Add your first section to get started
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {SECTION_TYPES.filter((s) => s.type !== 'custom').map((s) => (
              <button
                key={s.type}
                type="button"
                onClick={() => handleAdd(s.type)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-1.5">
          {sections.map((sec, idx) => {
            const isSelected = sec.id === selectedSectionId;
            const Icon = SECTION_ICONS[sec.type] || FilePlus;
            return (
              <div
                key={sec.id}
                onClick={() => handleSelect(sec.id)}
                className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  {editingId === sec.id ? (
                    <div
                      className="flex items-center gap-1 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveRename(sec.id, e)}
                        className="w-full rounded px-1.5 py-0.5 text-xs text-slate-900 bg-white border border-slate-300"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={(e) => saveRename(sec.id, e)}
                        className="p-0.5 text-emerald-400 hover:text-emerald-300"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm font-medium truncate">
                      {sec.title}
                    </span>
                  )}
                </div>

                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    title="Move up"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Rename"
                    onClick={(e) => startRename(sec, e)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={sec.visible ? 'Hide' : 'Show'}
                    onClick={() => toggleSectionVisibility(sec.id)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    {sec.visible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Remove section"
                    onClick={() => setRemoveTarget(sec)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-3 mt-2 border-t border-slate-200 relative" ref={menuRef}>
        {menuOpen && (
          <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-40 max-h-72 overflow-y-auto">
            {[
              { type: 'header', label: 'Header', icon: IdCard },
              { type: 'custom', label: 'Custom section', icon: FilePlus },
            ].map(({ type, label, icon: Icon }) => {
              const isAdded = type !== 'custom' && existingTypes.has(type);
              return (
                <button
                  key={type}
                  type="button"
                  disabled={isAdded}
                  onClick={() => handleAdd(type)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-slate-400" />
                    {label}
                  </span>
                  {isAdded && (
                    <span className="text-[10px] text-slate-400">Added</span>
                  )}
                </button>
              );
            })}

            <div className="my-1 border-t border-slate-100" />
            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Your collections
            </div>
            {collections.length === 0 ? (
              <div className="px-3 py-1.5 text-xs text-slate-400">
                Create a collection in Library
              </div>
            ) : (
              collections.map((col) => {
                const isBuiltInType = [
                  'skills',
                  'projects',
                  'experience',
                  'education',
                  'summary',
                ].includes(col.templateType);
                const isAdded = isBuiltInType
                  ? existingTypes.has(col.templateType)
                  : existingCollectionIds.has(col._id);
                return (
                  <button
                    key={col._id}
                    type="button"
                    disabled={isAdded}
                    onClick={() => {
                      if (isBuiltInType) {
                        addSection(col.templateType);
                      } else {
                        addCollectionSection(col);
                      }
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span className="truncate">{col.name}</span>
                    {isAdded && (
                      <span className="text-[10px] text-slate-400">Added</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add section
        </Button>
      </div>

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          deleteSection(removeTarget.id);
          setRemoveTarget(null);
        }}
        title="Remove section?"
        message={`"${removeTarget?.title}" will be removed from this resume. Your library data will not be deleted.`}
        confirmLabel="Remove"
        variant="danger"
      />
    </div>
  );
}
