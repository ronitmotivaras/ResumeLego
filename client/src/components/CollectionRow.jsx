import { Link } from 'react-router-dom';
import {
  Pencil,
  Trash2,
  Wrench,
  FolderGit2,
  Briefcase,
  GraduationCap,
  AlignLeft,
  List,
  Layers,
} from 'lucide-react';

const TYPE_ICONS = {
  skills: Wrench,
  projects: FolderGit2,
  experience: Briefcase,
  education: GraduationCap,
  summary: AlignLeft,
  simple: List,
  entries: Layers,
};

export default function CollectionRow({
  collection,
  selectMode,
  checked,
  onToggle,
  onRename,
  onDelete,
}) {
  const Icon = TYPE_ICONS[collection.templateType] || Layers;
  const count = collection.itemCount || 0;
  const countText =
    count === 0
      ? 'Nothing added yet'
      : count === 1
      ? '1 item'
      : `${count} items`;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-slate-300 transition-colors">
      <div>
        <div className="flex items-center gap-2 text-slate-900 font-semibold">
          {selectMode && (
            <input
              type="checkbox"
              checked={checked}
              onChange={onToggle}
              className="rounded border-slate-300 cursor-pointer shrink-0"
              aria-label={`Select ${collection.name}`}
            />
          )}
          <Icon className="h-4 w-4 text-slate-400 shrink-0" />
          <Link
            to={`/library/c/${collection._id}`}
            className="truncate hover:underline focus:outline-none focus:ring-2 focus:ring-slate-900 rounded"
          >
            {collection.name}
          </Link>
        </div>
        <p className="mt-2 text-xs text-slate-500">{countText}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <Link
          to={`/library/c/${collection._id}`}
          className="inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-slate-400 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 text-xs px-2.5 py-1.5"
        >
          Open
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Rename"
            onClick={onRename}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={onDelete}
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
