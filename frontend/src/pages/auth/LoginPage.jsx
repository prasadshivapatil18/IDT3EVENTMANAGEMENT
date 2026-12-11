import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Sparkles, Mail, Lock, ArrowRight, ShieldAlert, KeyRound, CheckCircle2 } from 'lucide-react';
import { useAuth, DEMO_ACCOUNTS } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [demoResetToken, setDemoResetToken] = useState(null);

  const { login, demoLogin } = useAuth();
  const { toastSuccess, toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectByRole = (role) => {
    if (role === 'super_admin') navigate('/admin/dashboard');
    else if (role === 'coordinator') navigate('/coordinator/dashboard');
    else if (role === 'staff') navigate('/staff/dashboard');
    else navigate('/student/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toastSuccess(`Welcome back, ${user.name}!`);
      redirectByRole(user.role);
    } catch (err) {
      toastError(err.response?.data?.detail || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (roleKey) => {
    setLoading(true);
    try {
      const user = await demoLogin(roleKey);
      toastSuccess(`Logged in as ${DEMO_ACCOUNTS[roleKey].label}`);
      redirectByRole(user.role);
    } catch (err) {
      toastError('Demo login failed. Please ensure the database is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await authApi.forgotPassword(forgotEmail);
      setForgotSubmitted(true);
      if (res.data.demo_reset_token) {
        setDemoResetToken(res.data.demo_reset_token);
      }
      toastSuccess('Password reset link generated.');
    } catch (err) {
      toastError(err.response?.data?.detail || 'Failed to process password reset request.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md">
        {/* Brand Logo Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 shadow-md shadow-brand-500/30 text-white flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight text-slate-900 dark:text-white">
              Nex<span className="text-brand-600 dark:text-brand-400">Event</span>
            </span>
          </Link>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-4">Sign in to your account</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Access your institutional event portal and responsibilities
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                University Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="e.g. admin@campus.edu"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-md shadow-brand-500/30 hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-2"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-3">
              One-Click Evaluation Logins
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemo('super_admin')}
                className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5 text-left hover:bg-rose-100/70 dark:border-rose-900/50 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 transition-colors"
              >
                <span className="block text-[11px] font-bold text-rose-700 dark:text-rose-300">👑 Super Admin</span>
                <span className="block text-[10px] text-slate-500 truncate">admin@campus.edu</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemo('coordinator')}
                className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5 text-left hover:bg-indigo-100/70 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 transition-colors"
              >
                <span className="block text-[11px] font-bold text-indigo-700 dark:text-indigo-300">🎯 Coordinator</span>
                <span className="block text-[10px] text-slate-500 truncate">coord@campus.edu</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemo('staff')}
                className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 text-left hover:bg-emerald-100/70 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 transition-colors"
              >
                <span className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">⚡ Staff / Vol</span>
                <span className="block text-[10px] text-slate-500 truncate">staff1@campus.edu</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemo('student')}
                className="rounded-xl border border-amber-200 bg-amber-50/50 p-2.5 text-left hover:bg-amber-100/70 dark:border-amber-900/50 dark:bg-amber-950/20 dark:hover:bg-amber-950/40 transition-colors"
              >
                <span className="block text-[11px] font-bold text-amber-700 dark:text-amber-300">🎓 Student</span>
                <span className="block text-[10px] text-slate-500 truncate">student1@campus.edu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Link */}
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
            Register here
          </Link>
        </p>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reset Account Password</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter your registered email address to receive password reset instructions.
            </p>

            {!forgotSubmitted ? (
              <form onSubmit={handleForgotPassword} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    University Email
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                    placeholder="student1@campus.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
                  >
                    Send Reset Token
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 text-xs text-emerald-600 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Reset request processed!</span>
                </div>
                {demoResetToken && (
                  <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs space-y-1">
                    <p className="text-slate-500">Demo Reset Token Generated:</p>
                    <p className="font-mono text-[11px] break-all bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700">
                      {demoResetToken}
                    </p>
                  </div>
                )}
                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => {
                      setShowForgotModal(false);
                      setForgotSubmitted(false);
                      setDemoResetToken(null);
                    }}
                    className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

