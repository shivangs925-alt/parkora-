import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ParkingSquare,
  CalendarPlus,
  ClipboardList,
  UserCircle,
  ShieldCheck,
  LogOut,
  RotateCcw,
  Home,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { demoStore } from '../services/demoStore';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, isAdmin, isDemoMode, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/parking', label: 'Parking Lot', icon: ParkingSquare },
    { to: '/booking', label: 'Book a Slot', icon: CalendarPlus },
    { to: '/my-bookings', label: 'My Bookings', icon: ClipboardList },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  if (isAdmin) {
    navItems.push({ to: '/admin', label: 'Admin Panel', icon: ShieldCheck });
  }

  const handleLogout = async () => {
    await logout();
    showToast('info', 'Signed out', 'You have been logged out of ParkSmart.');
    navigate('/');
  };

  const handleResetDemo = () => {
    demoStore.reset();
    showToast('info', 'Demo Data Reset', 'Parking slots and sample bookings restored to initial state.');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#172532] border-r border-[#2A4050] w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#2A4050]">
        <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="ParkSmart" className="w-8 h-8" />
          <div>
            <span className="font-display font-bold text-base text-white">
              Park<span className="text-[#A8ED65]">Smart</span>
            </span>
            <p className="text-[10px] text-[#54D6B5] uppercase tracking-wider">Control Center</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-[#AAB6C2] hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {isDemoMode && (
        <div className="mx-4 mt-4 p-3 rounded-xl bg-[#54D6B5]/10 border border-[#54D6B5]/30">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#54D6B5]">Simulated Demo Mode</span>
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-[11px] text-[#AAB6C2] hover:text-white inline-flex items-center gap-1"
              title="Reset demo data"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <p className="text-[11px] text-[#AAB6C2] mt-1">
            Bookings are simulated locally without Firebase credentials.
          </p>
        </div>
      )}

      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-[#A8ED65] text-[#101820] shadow-glow font-semibold'
                  : 'text-[#AAB6C2] hover:text-white hover:bg-[#1D303D]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#2A4050]">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#AAB6C2] hover:text-white hover:bg-[#1D303D]"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Back to Home</span>
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-[#2A4050] space-y-3">
        {user && (
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-[#A8ED65]/20 border border-[#A8ED65]/40 flex items-center justify-center text-[#A8ED65] font-bold text-sm shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
              <p className="text-xs text-[#AAB6C2] truncate">
                {user.role === 'admin' ? 'Administrator' : user.vehicleNumber || user.email}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-[#101820] hover:bg-red-500/15 text-[#AAB6C2] hover:text-red-300 border border-[#2A4050] hover:border-red-500/40 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
