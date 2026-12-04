import { useState } from 'react';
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

const SECTION_ICONS = {
  header: IdCard,
  summary: AlignLeft,
  skills: Wrench,
  projects: FolderGit2,
  experience: Briefcase,
  education: GraduationCap,
  custom: FilePlus,
};

export default function SectionListPanel({ onSelectSection }) {
  const {
    resume,
    selectedSectionId,
    selectSection,
    moveSection,
    toggleSectionVisibility,
    renameSection,
    addCustomSection,
    deleteSection,
  } = useEditorStore();

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  if (!resume) return null;

  const sections = [...resume.sections].sort((a, b) => a.order - b.order);

  const handleSelect = (id) => {
    selectSection(id);
    if (onSelectSection) onSelectSection(id);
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
                {sec.type === 'custom' && (
                  <button
                    type="button"
                    title="Delete custom section"
                    onClick={() => deleteSection(sec.id)}
                    className="p-0.5 rounded opacity-70 hover:opacity-100 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-3 mt-2 border-t border-slate-200">
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => addCustomSection()}
        >
          <Plus className="h-3.5 w-3.5" />
          Add section
        </Button>
      </div>
    </div>
  );
}
