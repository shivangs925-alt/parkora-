import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogIn, UserPlus, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin, isDemoMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  const handleSectionNav = (hash: string) => {
    setMobileOpen(false);
    if (!isHome) {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#101820]/90 backdrop-blur-lg border-b border-[#2A4050]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="ParkSmart Logo" className="w-9 h-9" />
          <div className="flex flex-col">
            <span className="font-display font-bold text-lg tracking-tight text-white leading-none">
              Park<span className="text-[#A8ED65]">Smart</span>
            </span>
            <span className="text-[10px] text-[#54D6B5] tracking-widest uppercase">
              Smart Mobility
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#AAB6C2]">
          <Link to="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleSectionNav('#features')}
            className="hover:text-white transition-colors"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleSectionNav('#how-it-works')}
            className="hover:text-white transition-colors"
          >
            How It Works
          </button>
          <Link to="/parking" className="hover:text-white transition-colors">
            Parking
          </Link>
          <button
            type="button"
            onClick={() => handleSectionNav('#contact')}
            className="hover:text-white transition-colors"
          >
            Contact
          </button>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isDemoMode && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#54D6B5]/15 text-[#54D6B5] border border-[#54D6B5]/30">
              Demo Mode
            </span>
          )}
          {user ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#54D6B5] hover:text-white px-3 py-2 rounded-xl bg-[#172532] border border-[#2A4050]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin
                </Link>
              )}
              <Link to="/dashboard" className="ps-btn-primary text-sm py-2 px-4">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#AAB6C2] hover:text-white px-3 py-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Link>
              <Link to="/register" className="ps-btn-primary text-sm py-2 px-4">
                <UserPlus className="w-4 h-4" />
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-xl bg-[#172532] border border-[#2A4050] text-white"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#172532] border-t border-[#2A4050] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-[#1D303D] text-white"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => handleSectionNav('#features')}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#1D303D] text-[#AAB6C2] hover:text-white"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => handleSectionNav('#how-it-works')}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#1D303D] text-[#AAB6C2] hover:text-white"
            >
              How It Works
            </button>
            <Link
              to="/parking"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-[#1D303D] text-[#AAB6C2] hover:text-white"
            >
              Parking
            </Link>
            <button
              type="button"
              onClick={() => handleSectionNav('#contact')}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#1D303D] text-[#AAB6C2] hover:text-white"
            >
              Contact
            </button>
          </div>

          <div className="pt-3 border-t border-[#2A4050] flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="ps-btn-primary text-sm w-full"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="ps-btn-secondary text-sm w-full"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#54D6B5]" />
                    Admin Dashboard
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="ps-btn-secondary text-sm w-full"
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="ps-btn-primary text-sm w-full"
                >
                  <UserPlus className="w-4 h-4" />
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
