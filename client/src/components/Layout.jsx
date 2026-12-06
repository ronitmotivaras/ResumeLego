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
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const { pathname } = useLocation();
  const hideSidebar = pathname === '/account';
  const close = () => setSidebarOpen(false);
  const handleNavClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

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
            className={`fixed lg:static inset-y-0 left-0 top-14 z-30 shrink-0 bg-white border-r border-slate-200 transition-all duration-200 ${
              sidebarOpen
                ? 'w-[260px] p-3 translate-x-0'
                : '-translate-x-full lg:translate-x-0 w-[260px] lg:w-14 p-3 lg:p-2'
            }`}
          >
            <nav className="space-y-1">
              <NavLink
                to="/"
                end
                onClick={handleNavClick}
                title="Resumes"
                className={(props) =>
                  `${linkClass(props)} ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`
                }
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className={!sidebarOpen ? 'lg:hidden' : ''}>Resumes</span>
              </NavLink>
              <NavLink
                to="/library"
                onClick={handleNavClick}
                title="Library"
                className={(props) =>
                  `${linkClass(props)} ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`
                }
              >
                <Library className="h-4 w-4 shrink-0" />
                <span className={!sidebarOpen ? 'lg:hidden' : ''}>Library</span>
              </NavLink>
              <NavLink
                to="/trash"
                onClick={handleNavClick}
                title="Trash"
                className={(props) =>
                  `${linkClass(props)} ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`
                }
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span className={!sidebarOpen ? 'lg:hidden' : ''}>Trash</span>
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

        <main className="flex-1 overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
