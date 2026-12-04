import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  FileText,
  Wrench,
  Layers,
  FolderGit2,
  Briefcase,
  GraduationCap,
  IdCard,
  Trash2,
} from 'lucide-react';
import TopBar from './TopBar';

const libraryItems = [
  { to: '/personal-details', label: 'Personal Details', icon: IdCard },
  { to: '/skills', label: 'Skills', icon: Wrench },
  { to: '/skill-groups', label: 'Skill Groups', icon: Layers },
  { to: '/projects', label: 'Projects', icon: FolderGit2 },
  { to: '/experience', label: 'Experience', icon: Briefcase },
  { to: '/education', label: 'Education', icon: GraduationCap },
];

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
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-14">
      <TopBar
        onToggleSidebar={
          hideSidebar ? undefined : () => setSidebarOpen((prev) => !prev)
        }
      />

      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {!hideSidebar && (
          <aside
            className={`fixed lg:static inset-y-0 left-0 top-14 z-30 w-[260px] shrink-0 bg-white border-r border-slate-200 p-3 transition-transform lg:translate-x-0 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <nav className="space-y-4">
              <div>
                <NavLink to="/" end onClick={close} className={linkClass}>
                  <FileText className="h-4 w-4" />
                  Resumes
                </NavLink>
              </div>

              <div>
                <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  My Library
                </div>
                <div className="space-y-1">
                  {libraryItems.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} onClick={close} className={linkClass}>
                      <Icon className="h-4 w-4" />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-1">
                <NavLink to="/trash" onClick={close} className={linkClass}>
                  <Trash2 className="h-4 w-4" />
                  Trash
                </NavLink>
              </div>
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
