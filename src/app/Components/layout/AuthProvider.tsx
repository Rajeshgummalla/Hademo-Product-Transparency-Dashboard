'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { api, setAccessToken } from '@/src/services/api';
import AuthOverlay from '../ui/AuthOverlay';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'super_admin' | 'compliance_officer' | 'product_manager' | 'viewer';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  updateUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const silentRefresh = async () => {
    try {
      const response = await api.post('/auth/refresh');
      const { accessToken } = response.data.data;
      setAccessToken(accessToken);

      // Fetch user profile or session info (simulated from user store, or we can get user info by calling a profile check,
      // or we can decode the JWT to get role, but let's do a simple call or mock response.
      // Wait, let's decode the JWT or get the user info from local storage / a simple fetch.
      // Better: we can add a simple profile check, or login response already contains user details.
      // Let's store user details in localStorage or just fetch user details if we want.
      // Since refresh response only returns accessToken in auth.controller.ts, let's check auth.controller.ts:
      // lines 207-215:
      // return res.status(200).json({ success: true, data: { accessToken } });
      // So the refresh endpoint only returns the accessToken.
      // Let's decode the JWT token on the frontend to get user ID and role! This is the standard stateless JWT pattern.
      // To decode without libraries, we can base64 decode the payload:
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      
      // Let's query details from server or simulate from token
      setUser({
        id: payload.id,
        role: payload.role,
        firstName: localStorage.getItem('user_firstName') || 'User',
        lastName: localStorage.getItem('user_lastName') || 'Profile',
        email: localStorage.getItem('user_email') || 'user@hedamo.com',
      });
    } catch (error) {
      console.log('Silent refresh failed. User must login.');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hasSession = localStorage.getItem('hasSession');
    if (hasSession) {
      silentRefresh();
    } else {
      setLoading(false);
    }
  }, []);

  const handleLoginSuccess = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user_firstName', userData.firstName);
    localStorage.setItem('user_lastName', userData.lastName);
    localStorage.setItem('user_email', userData.email);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setAccessToken(null);
      setUser(null);
      localStorage.removeItem('user_firstName');
      localStorage.removeItem('user_lastName');
      localStorage.removeItem('user_email');
      localStorage.removeItem('hasSession');
    }
  };

  const updateUser = (updatedUser: User | null) => {
    setUser(updatedUser);
    if (updatedUser) {
      localStorage.setItem('user_firstName', updatedUser.firstName);
      localStorage.setItem('user_lastName', updatedUser.lastName);
      localStorage.setItem('user_email', updatedUser.email);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-sm font-semibold text-gray-600 dark:text-gray-400">Loading Hedamo Session...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, logout, updateUser }}>
      {user ? children : <AuthOverlay onLoginSuccess={handleLoginSuccess} />}
    </AuthContext.Provider>
  );
}

// Alias declared here so useAuth can safely reference it
const Auth = AuthContext;

export function useAuth() {
  const context = useContext(Auth);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
