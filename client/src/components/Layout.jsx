import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { FileText, Library, Trash2 } from 'lucide-react';
import TopBar from './TopBar';

const linkClass = ({ isActive }) =>
  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-slate-900 text-white'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const hideSidebar = pathname === '/account';
  const close = () => setSidebarOpen(false);

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 pt-14 overflow-hidden">
      <TopBar
        onToggleSidebar={
          hideSidebar ? undefined : () => setSidebarOpen((prev) => !prev)
        }
      />

      <div className="flex-1 flex overflow-hidden">
        {!hideSidebar && (
          <aside
            className={`fixed lg:static inset-y-0 left-0 top-14 z-30 w-[260px] shrink-0 bg-white border-r border-slate-200 p-3 transition-transform lg:translate-x-0 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <nav className="space-y-1">
              <NavLink to="/" end onClick={close} className={linkClass}>
                <FileText className="h-4 w-4" />
                Resumes
              </NavLink>
              <NavLink to="/library" onClick={close} className={linkClass}>
                <Library className="h-4 w-4" />
                Library
              </NavLink>
              <NavLink to="/trash" onClick={close} className={linkClass}>
                <Trash2 className="h-4 w-4" />
                Trash
              </NavLink>
            </nav>
          </aside>
        )}

        {!hideSidebar && sidebarOpen && (
          <div
            onClick={close}
            className="fixed inset-0 top-14 z-20 bg-black/30 lg:hidden"
          />
        )}

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
