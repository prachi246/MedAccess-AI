// Public navbar for landing, login, signup, about pages.
import { Link, useLocation } from 'react-router-dom';
import { LogoIcon } from './Icons';

export function Navbar() {
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-navy-600 text-white">
            <LogoIcon size={22} />
          </div>
          <div className="leading-tight">
            <span className="text-lg font-bold text-navy-700">MedAccess</span>
            <p className="text-[10px] text-teal-600 font-medium tracking-wide">
              ACCESSIBLE PACKAGING
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
                location.pathname === link.to
                  ? 'text-navy-700 bg-navy-50'
                  : 'text-gray-600 hover:text-navy-700 hover:bg-gray-50'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/login"
            className="text-sm font-medium px-4 py-2 rounded-lg text-navy-700 border border-navy-200 hover:bg-navy-50 transition-colors"
          >
            Login
          </Link>
          <Link
            to="/signup"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-navy-600 text-white hover:bg-navy-700 transition-colors"
          >
            Get Started
          </Link>
        </nav>
      </div>
    </header>
  );
}
