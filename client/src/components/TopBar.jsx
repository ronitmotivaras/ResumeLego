import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, Settings, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../features/auth/useAuth';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function TopBar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-900 hover:opacity-85 transition-opacity cursor-pointer"
        >
          <span className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
            <Layers className="h-4 w-4" />
          </span>
          <span className="text-xl font-bold tracking-tight">ResumeLego</span>
        </button>
      </div>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 cursor-pointer"
          aria-label="User menu"
        >
          {getInitials(user?.name)}
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50">
            <div className="px-4 py-2.5 border-b border-slate-100">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {user?.name}
              </div>
              <div className="text-xs text-slate-500 truncate">{user?.email}</div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/account');
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-slate-400" />
              Account settings
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
