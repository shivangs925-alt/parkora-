import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, ShieldCheck, User, KeyRound } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
} from '../services/authService';
import { isValidEmail, getErrorMessage } from '../utils/validation';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const { isDemoMode, signInDemoAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isDemoMode && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await loginWithEmail(email, password, rememberMe);
      showToast('success', 'Welcome back!', `Signed in as ${profile.fullName}`);
      navigate(profile.role === 'admin' ? '/admin' : redirectTarget, { replace: true });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Unable to sign in. Check your credentials.');
      setError(msg);
      showToast('error', 'Login Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const profile = await loginWithGoogle();
      showToast('success', 'Google Sign-In Successful', `Welcome, ${profile.fullName}`);
      navigate(profile.role === 'admin' ? '/admin' : redirectTarget, { replace: true });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Google authentication failed.');
      setError(msg);
      showToast('error', 'Google Sign-In', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = (role: 'user' | 'admin') => {
    signInDemoAccount(role);
    showToast(
      'info',
      role === 'admin' ? 'Demo Admin Active' : 'Demo User Active',
      'Running in local simulated Demo Mode.'
    );
    navigate(role === 'admin' ? '/admin' : redirectTarget, { replace: true });
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(resetEmail)) {
      setError('Enter a valid email address to receive a password reset link.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await requestPasswordReset(resetEmail);
      showToast(
        'success',
        isDemoMode ? 'Demo Reset Simulated' : 'Reset Email Sent',
        isDemoMode
          ? 'In live Firebase mode, a password reset email is dispatched to your inbox.'
          : `Check ${resetEmail} for password reset instructions.`
      );
      setForgotMode(false);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Could not send reset email.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101820] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md ps-card p-6 sm:p-8 space-y-6">
          <div className="text-center">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="ParkSmart" className="w-12 h-12 mx-auto mb-3" />
            <h1 className="font-display font-bold text-2xl text-white">
              {forgotMode ? 'Reset Password' : 'Welcome Back'}
            </h1>
            <p className="text-sm text-[#AAB6C2] mt-1">
              {forgotMode
                ? 'Enter your email to receive reset instructions'
                : 'Sign in to manage your ParkSmart bookings'}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300">
              {error}
            </div>
          )}

          {forgotMode ? (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Account Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="ps-input"
                  required
                />
              </div>
              <button type="submit" disabled={submitting} className="ps-btn-primary w-full">
                <KeyRound className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError(null);
                }}
                className="w-full text-xs text-[#AAB6C2] hover:text-white"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@parksmart.demo"
                    className="ps-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="ps-input pr-11"
                      required={!isDemoMode}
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

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-[#AAB6C2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#2A4050] bg-[#101820] text-[#A8ED65] focus:ring-[#A8ED65]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setResetEmail(email);
                      setError(null);
                    }}
                    className="text-[#54D6B5] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <button type="submit" disabled={submitting} className="ps-btn-primary w-full">
                  <LogIn className="w-4 h-4" />
                  {submitting ? 'Signing in...' : 'Login'}
                </button>
              </form>

              {!isDemoMode && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleLogin}
                  className="ps-btn-secondary w-full text-sm"
                >
                  Continue with Google
                </button>
              )}

              {isDemoMode && (
                <div className="pt-4 border-t border-[#2A4050] space-y-2.5">
                  <p className="text-xs text-center text-[#54D6B5] font-medium">
                    Demo Mode Active (No Firebase .env configured)
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDemoLogin('user')}
                      className="ps-btn-secondary text-xs py-2.5 px-3"
                    >
                      <User className="w-3.5 h-3.5 text-[#A8ED65]" />
                      Demo Driver
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDemoLogin('admin')}
                      className="ps-btn-secondary text-xs py-2.5 px-3"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#54D6B5]" />
                      Demo Admin
                    </button>
                  </div>
                </div>
              )}

              <p className="text-center text-xs text-[#AAB6C2]">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-[#A8ED65] hover:underline font-semibold">
                  Create Account
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
