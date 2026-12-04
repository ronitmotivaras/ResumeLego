import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { libraryApi } from '../api/libraryApi';

export default function UsedInPopover({ collectionKey, itemId, count }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const { data, isLoading } = useQuery({
    queryKey: ['item-usage', collectionKey, itemId],
    queryFn: () => libraryApi.getItemUsage(collectionKey, itemId),
    enabled: open,
  });

  if (!count) return <span className="text-slate-400">-</span>;

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline cursor-pointer"
      >
        Used in {count} {count === 1 ? 'resume' : 'resumes'}
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-white border border-slate-200 shadow-lg py-2 z-30">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Used in
          </div>
          {isLoading ? (
            <div className="px-3 py-1.5 text-xs text-slate-500">Loading...</div>
          ) : (data?.resumes || []).length === 0 ? (
            <div className="px-3 py-1.5 text-xs text-slate-500">No resumes</div>
          ) : (
            <div className="max-h-48 overflow-y-auto">
              {data.resumes.map((r) => (
                <Link
                  key={r._id}
                  to={`/resumes/${r._id}`}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900 truncate"
                >
                  {r.title}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
