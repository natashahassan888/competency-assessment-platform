import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { User, UserRole } from '../types';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: 'CANDIDATE' | 'RECRUITER';
  companyName?: string;
  headline?: string;
  skills?: string[];
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sa_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    const storedToken = localStorage.getItem('sa_token');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await apiClient.get<User>('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('sa_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const { data } = await apiClient.post<{ accessToken: string; user: User }>('/auth/login', {
      email,
      password,
    });
    // New recruiters must wait for administrator approval.
    if (data.user.role === 'RECRUITER' && !data.user.recruiterProfile?.isVerified)
      throw new Error('Account awaiting administrator approval.');
    localStorage.setItem('sa_token', data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: RegisterPayload) => {
    const { data } = await apiClient.post<{ accessToken: string; user: User }>(
      '/auth/register',
      payload,
    );
    // New recruiters must wait for administrator approval.
    if (data.user.role === 'RECRUITER' && !data.user.recruiterProfile?.isVerified)
      throw new Error('Account awaiting administrator approval.');
    localStorage.setItem('sa_token', data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('sa_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshProfile }}>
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

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'RECRUITER':
      return '/recruiter';
    default:
      return '/candidate';
  }
}
