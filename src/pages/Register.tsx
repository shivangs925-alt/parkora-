import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { registerWithEmail } from '../services/authService';
import {
  getErrorMessage,
  isValidEmail,
  isValidPhone,
  isValidVehicleNumber,
  validatePassword,
} from '../utils/validation';

export function Register() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    vehicleNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isDemoMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    if (form.vehicleNumber.trim() && !isValidVehicleNumber(form.vehicleNumber)) {
      setError('Enter a valid vehicle registration number (e.g. MH12AB4821).');
      return;
    }
    const pwdErr = validatePassword(form.password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await registerWithEmail({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        vehicleNumber: form.vehicleNumber,
        password: form.password,
      });
      showToast(
        'success',
        'Account Created',
        isDemoMode
          ? `Registered ${profile.fullName} in Demo Mode.`
          : `Welcome to ParkSmart, ${profile.fullName}!`
      );
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Registration failed. Please try again.');
      setError(msg);
      showToast('error', 'Registration Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101820] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg ps-card p-6 sm:p-8 space-y-6">
          <div className="text-center">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="ParkSmart" className="w-12 h-12 mx-auto mb-3" />
            <h1 className="font-display font-bold text-2xl text-white">Create Your Account</h1>
            <p className="text-sm text-[#AAB6C2] mt-1">
              {isDemoMode
                ? 'Creates a simulated account in local Demo Mode'
                : 'Start booking smart parking slots in seconds'}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aarav Sharma"
                className="ps-input"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="aarav@example.com"
                  className="ps-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="ps-input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                Vehicle Registration Number (Optional)
              </label>
              <input
                type="text"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })}
                placeholder="MH12AB4821"
                className="ps-input uppercase font-mono"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min. 6 characters"
                    className="ps-input pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#AAB6C2] hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Confirm Password *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="ps-input"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="ps-btn-primary w-full">
              <UserPlus className="w-4 h-4" />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-xs text-[#AAB6C2]">
            Already registered?{' '}
            <Link to="/login" className="text-[#A8ED65] hover:underline font-semibold">
              Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
