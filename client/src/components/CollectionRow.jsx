import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { STARTER_META, formatCount } from '../constants/starterCollections';

export default function CollectionRow({
  collection,
  onRename,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const menuBtnRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);
  const meta =
    STARTER_META[collection.starterKey] ||
    STARTER_META[collection.templateType] ||
    STARTER_META.collection ||
    STARTER_META.custom;
  const Icon = meta.icon;
  const count = collection.itemCount || 0;
  const isSkills = collection.templateType === 'skills';
  const countText =
    count === 0
      ? 'Nothing added yet'
      : isSkills
      ? formatCount(count, 'group', 'groups')
      : formatCount(count, 'item', 'items');

  const usedCount = collection.usedInResumes || 0;
  const usedText =
    usedCount === 0
      ? 'Not used yet'
      : `Used in ${formatCount(usedCount, 'resume', 'resumes')}`;
  const isEmpty = count === 0;
  const targetUrl = `/library/c/${collection._id}`;

  const handleCardClick = () => {
    navigate(targetUrl);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className={`bg-white rounded-xl border p-5 flex flex-col justify-between transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
        isEmpty
          ? 'border-dashed border-slate-300 hover:border-slate-400'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 text-slate-900 font-semibold min-w-0">
            <div
              className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${meta.bg}`}
            >
              <Icon className={`h-4 w-4 ${meta.color}`} />
            </div>
            <span className="truncate">{collection.name}</span>
          </div>

          {!collection.isStarter && (
            <div ref={menuRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                ref={menuBtnRef}
                type="button"
                aria-label={`More actions for ${collection.name}`}
                title="More actions"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setMenuOpen(false);
                    menuBtnRef.current?.focus();
                  }
                }}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setMenuOpen(false);
                      menuBtnRef.current?.focus();
                    }
                  }}
                  role="menu"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setMenuOpen(false);
                  }}
                  className="absolute right-0 top-full mt-1 z-20 w-36 rounded-lg bg-white border border-slate-200 shadow-lg py-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onRename();
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete();
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {isEmpty ? (
          <div className="mt-3">
            <p className="text-xs text-slate-500">Nothing added yet</p>
            <Link
              to={targetUrl}
              onClick={(e) => e.stopPropagation()}
              className="inline-block mt-1 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              + Add first {isSkills ? 'group' : 'item'}
            </Link>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-xs text-slate-600">{countText}</p>
          </div>
        )}
      </div>
    </div>
  );
}
