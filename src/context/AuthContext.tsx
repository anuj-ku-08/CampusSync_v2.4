import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, AutomatedAlert } from '../types';
import { api, authStorage } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  alerts: AutomatedAlert[];
  allUsers: User[];
  unreadAlertCount: number;
  login: (email: string, password?: string) => Promise<void>;
  logout: () => void;
  refreshUserData: () => Promise<void>;
  refreshAlerts: () => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  switchToUser: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_CREDENTIALS: Record<string, { email: string; name: string; label: string; desc: string }> = {
  STUDENT: {
    email: 'aarav@college.edu',
    name: 'Aarav Sharma',
    label: 'Student Portal',
    desc: 'Roll CS22B104 · Sem 5 · Anti-Proxy QR Scan & Hostel Logs',
  },
  FACULTY: {
    email: 'gupta@college.edu',
    name: 'Prof. S. Gupta',
    label: 'Faculty Portal',
    desc: 'Dept of CSE · 15s Rotating QR Sessions & Manual Overrides',
  },
  WARDEN: {
    email: 'warden@hostel.edu',
    name: 'R. K. Verma',
    label: 'Hostel Warden',
    desc: 'Ramanujan Block B · 10:00 PM Nightly Curfew & Violations',
  },
  ADMIN: {
    email: 'admin@college.edu',
    name: 'Dr. M. K. Rao (Dean)',
    label: 'Chief Administrator',
    desc: 'Academic Affairs · Geofence Venues, Reports & Audit Logs',
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(authStorage.getToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [alerts, setAlerts] = useState<AutomatedAlert[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  const fetchAlerts = async () => {
    try {
      const data = await api.getAlerts();
      setAlerts(data);
    } catch {
      // Ignored if unauthenticated
    }
  };

  const fetchAllUsers = async () => {
    try {
      const usrs = await api.getUsers();
      setAllUsers(usrs);
    } catch {
      // Ignored if unauthenticated
    }
  };

  const refreshUserData = async () => {
    if (!authStorage.getToken()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await api.getMe();
      setUser(me);
      await Promise.all([fetchAlerts(), fetchAllUsers()]);
    } catch (err) {
      console.error('Failed to load authenticated user profile', err);
      authStorage.clearToken();
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUserData();
  }, []);

  const login = async (email: string, password = 'password123') => {
    setIsLoading(true);
    try {
      const res = await api.login(email, password);
      authStorage.setToken(res.token);
      setToken(res.token);
      setUser(res.user);
      await Promise.all([fetchAlerts(), fetchAllUsers()]);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authStorage.clearToken();
    setToken(null);
    setUser(null);
    setAlerts([]);
  };

  const switchDemoRole = async (role: UserRole) => {
    const cred = DEMO_CREDENTIALS[role];
    if (cred) {
      await login(cred.email, 'password123');
    }
  };

  const switchToUser = async (email: string) => {
    await login(email, 'password123');
  };

  const unreadAlertCount = alerts.filter((a) => !a.read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        alerts,
        allUsers,
        unreadAlertCount,
        login,
        logout,
        refreshUserData,
        refreshAlerts: fetchAlerts,
        switchDemoRole,
        switchToUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
