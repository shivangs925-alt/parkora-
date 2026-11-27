import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save, UserCircle } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { changeUserPassword, updateCurrentUserProfile } from '../services/authService';
import { getErrorMessage, isValidPhone, isValidVehicleNumber, validatePassword } from '../utils/validation';

export function Profile() {
  const { user, isDemoMode, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (fullName.trim().length < 2) {
      showToast('error', 'Invalid Name', 'Full name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && !isValidPhone(phone)) {
      showToast('error', 'Invalid Phone', 'Enter a valid 10–15 digit phone number.');
      return;
    }
    if (vehicleNumber.trim() && !isValidVehicleNumber(vehicleNumber)) {
      showToast('error', 'Invalid Plate', 'Enter a valid vehicle registration number.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateCurrentUserProfile(user.uid, {
        fullName,
        phone,
        vehicleNumber,
      });
      setUser(updated);
      showToast('success', 'Profile Updated', 'Your personal and vehicle details have been saved.');
    } catch (err: unknown) {
      showToast('error', 'Update Failed', getErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePassword(newPassword);
    if (err) {
      showToast('error', 'Weak Password', err);
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('error', 'Mismatch', 'New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changeUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast(
        'success',
        isDemoMode ? 'Password Change Simulated' : 'Password Updated',
        isDemoMode
          ? 'In live Firebase mode, your account password is updated securely.'
          : 'Your password has been changed.'
      );
    } catch (error: unknown) {
      showToast(
        'error',
        'Password Update Failed',
        getErrorMessage(error, 'You may need to sign in again before changing your password.')
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <AppLayout
      title="User Profile"
      subtitle="Manage your driver identity, vehicle plate, and account security"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-7 ps-card p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-[#2A4050]">
            <div className="w-14 h-14 rounded-2xl bg-[#A8ED65]/15 border border-[#A8ED65]/35 flex items-center justify-center text-[#A8ED65]">
              <UserCircle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white">{user?.fullName}</h2>
              <p className="text-xs text-[#AAB6C2]">
                {user?.email} &bull; Role:{' '}
                <span className="text-[#54D6B5] uppercase font-semibold">{user?.role}</span>
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="ps-input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                Email Address (Read-only)
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="ps-input opacity-60 cursor-not-allowed"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="ps-input"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Vehicle Registration Number
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="MH12AB4821"
                  className="ps-input font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={savingProfile} className="ps-btn-primary">
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Security & Password */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleChangePassword} className="ps-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#54D6B5]" />
              <h2 className="font-display font-bold text-lg text-white">Change Password</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="ps-input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="ps-input"
                required
              />
            </div>

            <button type="submit" disabled={savingPassword} className="ps-btn-secondary w-full">
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <div className="ps-card p-6 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-white">Session Control</h3>
              <p className="text-xs text-[#AAB6C2]">Sign out of ParkSmart on this device</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
