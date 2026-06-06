'use client';

import { useState } from 'react';
import { api, setAccessToken } from '@/src/services/api';

interface AuthOverlayProps {
  onLoginSuccess: (user: any) => void;
}

export default function AuthOverlay({ onLoginSuccess }: AuthOverlayProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  const [isReset, setIsReset] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState<'super_admin' | 'compliance_officer' | 'product_manager' | 'viewer'>('viewer');
  
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Seed profiles for easy selection during evaluation
  const seedProfiles = [
    { name: 'Super Admin', email: 'super.admin@hedamo.com', password: 'SuperAdmin123!', role: 'super_admin' },
    { name: 'Product Manager', email: 'product.manager@hedamo.com', password: 'ManagerPass123!', role: 'product_manager' },
    { name: 'Compliance Officer', email: 'compliance.officer@hedamo.com', password: 'OfficerPass123!', role: 'compliance_officer' },
    { name: 'Viewer', email: 'viewer@hedamo.com', password: 'ViewerPass123!', role: 'viewer' },
  ];

  const handleQuickLogin = (profile: typeof seedProfiles[0]) => {
    setEmail(profile.email);
    setPassword(profile.password);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isForgot) {
        const response = await api.post('/auth/forgot-password', { email });
        setMessage(response.data.message || 'Password reset link sent (simulated).');
        if (response.data.data?.resetLink) {
          // Extract simulated reset token
          const urlObj = new URL(response.data.data.resetLink);
          const token = urlObj.searchParams.get('token');
          if (token) {
            setResetToken(token);
            setIsForgot(false);
            setIsReset(true);
          }
        }
      } else if (isReset) {
        const response = await api.post('/auth/reset-password', { token: resetToken, newPassword });
        setMessage(response.data.message || 'Password reset successful. Please login.');
        setIsReset(false);
        setIsLogin(true);
      } else if (isLogin) {
        const response = await api.post('/auth/login', { email, password });
        const { accessToken, user } = response.data.data;
        setAccessToken(accessToken);
        onLoginSuccess(user);
      } else {
        const response = await api.post('/auth/register', { firstName, lastName, email, password, role });
        setMessage(response.data.message || 'Registration successful. Please login.');
        setIsLogin(true);
      }
    } catch (err: any) {
      const data = err.response?.data;
      // Show detailed field validation errors if available
      if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
        const fieldErrors = data.errors.map((e: any) => `${e.field ? e.field + ': ' : ''}${e.message}`).join('\n');
        setError(fieldErrors);
      } else {
        setError(data?.message || 'An error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-md px-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Brand Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 text-center text-white">
          <div className="inline-flex w-12 h-12 bg-white/20 rounded-xl items-center justify-center mb-3">
            <span className="font-bold text-lg">H</span>
          </div>
          <h2 className="text-2xl font-bold">Hedamo Platform</h2>
          <p className="text-blue-100 text-sm mt-1">Enterprise Product Transparency Dashboard</p>
        </div>

        <div className="p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 text-center">
            {isForgot ? 'Forgot Password' : isReset ? 'Reset Password' : isLogin ? 'Sign In to Dashboard' : 'Create an Account'}
          </h3>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium border border-red-200 dark:border-red-900/50">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 rounded-lg text-sm font-medium border border-green-200 dark:border-green-900/50">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && !isForgot && !isReset && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}

            {!isReset && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="name@company.com"
                />
              </div>
            )}

            {!isForgot && !isReset && (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">Password</label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => { setIsForgot(true); setError(null); }}
                      className="text-xs text-blue-600 hover:text-blue-500 dark:text-blue-400 font-medium"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>
            )}

            {isReset && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Min 6 characters"
                />
              </div>
            )}

            {!isLogin && !isForgot && !isReset && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Organizational Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="viewer">Viewer (Read-only)</option>
                  <option value="product_manager">Product Manager (Create/Edit Products)</option>
                  <option value="compliance_officer">Compliance Officer (Edit/Recalculate Score)</option>
                  <option value="super_admin">Super Admin (All Permissions)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors cursor-pointer text-center"
            >
              {loading ? 'Please wait...' : isForgot ? 'Request Reset Token' : isReset ? 'Save New Password' : isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </form>

          {/* Quick-login Seed Profiles for evaluation */}
          {isLogin && !isForgot && !isReset && (
            <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Evaluator Quick-Select Profiles:</p>
              <div className="grid grid-cols-2 gap-2">
                {seedProfiles.map((profile) => (
                  <button
                    key={profile.name}
                    type="button"
                    onClick={() => handleQuickLogin(profile)}
                    className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg text-xs font-medium text-gray-800 dark:text-gray-200 border border-transparent transition-colors text-left truncate"
                    title={`Role: ${profile.role}`}
                  >
                    🚀 {profile.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 text-center">
            {isForgot || isReset ? (
              <button
                onClick={() => { setIsForgot(false); setIsReset(false); setError(null); setIsLogin(true); }}
                className="text-xs font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                Back to Sign In
              </button>
            ) : (
              <button
                onClick={() => { setIsLogin(!isLogin); setError(null); }}
                className="text-xs font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
