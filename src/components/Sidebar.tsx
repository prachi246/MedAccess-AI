// Sidebar shown on all authenticated pages.
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  DashboardIcon,
  PlusIcon,
  HistoryIcon,
  InfoIcon,
  UserIcon,
  LogoutIcon,
  LogoIcon,
  MenuIcon,
  XIcon,
} from './Icons';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/new-analysis', label: 'New Analysis', Icon: PlusIcon },
  { to: '/history', label: 'Analysis History', Icon: HistoryIcon },
  { to: '/about', label: 'About Project', Icon: InfoIcon },
  { to: '/profile', label: 'Profile', Icon: UserIcon },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = user?.displayName || user?.email || 'User';

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const content = (
    <div className="flex flex-col h-full">
      <Link to="/dashboard" className="flex items-center gap-2 px-5 py-5 border-b border-gray-100">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-navy-600 text-white shrink-0">
          <LogoIcon size={22} />
        </div>
        <div className="leading-tight min-w-0">
          <span className="text-lg font-bold text-navy-700 block">MedAccess</span>
          <p className="text-[10px] text-teal-600 font-medium tracking-wide truncate">
            ACCESSIBLE PACKAGING
          </p>
        </div>
      </Link>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-navy-50 text-navy-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-navy-700'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 px-3 py-3">
        <div className="flex items-center gap-3 px-2 py-2 mb-1 min-w-0">
          <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-semibold shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-gray-600 truncate">{displayName}</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors w-full"
        >
          <LogoutIcon size={18} />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-30 p-2 rounded-lg bg-white border border-gray-200 shadow-sm"
        aria-label="Open menu"
      >
        <MenuIcon size={20} />
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-gray-100 flex-col h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 bg-white shadow-xl h-full">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-gray-100"
            >
              <XIcon size={20} />
            </button>
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
