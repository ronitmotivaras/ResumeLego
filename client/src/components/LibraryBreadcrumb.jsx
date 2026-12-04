import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function LibraryBreadcrumb() {
  return (
    <div className="mb-4">
      <Link
        to="/library"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to library
      </Link>
    </div>
  );
}
