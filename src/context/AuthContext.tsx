'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '@/lib/api';
import { signInWithGooglePopup } from '@/lib/firebase';
import type { Role, User } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'PLAYER' | 'OWNER';
  }) => Promise<User>;
  loginWithGoogle: (role?: 'PLAYER' | 'OWNER') => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getDashboardPathByRole(role: Role): string {
  if (role === 'ADMIN') return '/dashboard/admin';
  if (role === 'OWNER') return '/dashboard/owner';
  return '/dashboard/player';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      setToken(existingToken);
      const res = await apiFetch<{ success: boolean; data: { user: User } }>('/auth/me');
      setUser(res.data.user);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiFetch<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuth: true,
      }
    );
    setStoredToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'PLAYER' | 'OWNER';
  }): Promise<User> => {
    const res = await apiFetch<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
        skipAuth: true,
      }
    );
    setStoredToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const loginWithGoogle = async (role?: 'PLAYER' | 'OWNER'): Promise<User> => {
    const idToken = await signInWithGooglePopup();
    const res = await apiFetch<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/google',
      {
        method: 'POST',
        body: JSON.stringify({ idToken, role }),
        skipAuth: true,
      }
    );
    setStoredToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
