import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext();

export const DEMO_ACCOUNTS = {
  super_admin: {
    email: 'admin@campus.edu',
    password: 'Admin@123',
    label: 'Super Admin',
    desc: 'Full system oversight, approvals, analytics & config',
  },
  coordinator: {
    email: 'coordinator@campus.edu',
    password: 'Coord@123',
    label: 'Event Coordinator',
    desc: 'Create events, manage staff allocation & budgets',
  },
  staff: {
    email: 'staff1@campus.edu',
    password: 'Staff@123',
    label: 'Staff / Volunteer',
    desc: 'Personal timetable, QR check-in & task kanban',
  },
  student: {
    email: 'student1@campus.edu',
    password: 'Student@123',
    label: 'Student / Participant',
    desc: 'Discover events, register & download QR tickets',
  },
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyUser = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const res = await authApi.getMe();
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        } catch (err) {
          console.error('Session verification failed:', err);
          logout();
        }
      }
      setLoading(false);
    };
    verifyUser();
  }, []);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    const { access_token, user: userData } = res.data;
    setToken(access_token);
    setUser(userData);
    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(userData));
    return userData;
  };

  const register = async (userData) => {
    const res = await authApi.register(userData);
    const { access_token, user: newUser } = res.data;
    setToken(access_token);
    setUser(newUser);
    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(newUser));
    return newUser;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const demoLogin = async (roleKey) => {
    const demo = DEMO_ACCOUNTS[roleKey];
    if (demo) {
      return await login(demo.email, demo.password);
    }
    throw new Error('Unknown demo role');
  };

  const updateUserProfile = (updatedData) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedData };
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        demoLogin,
        updateUserProfile,
        isAuthenticated: !!token && !!user,
        isSuperAdmin: user?.role === 'super_admin',
        isCoordinator: user?.role === 'coordinator' || user?.role === 'super_admin',
        isStaff: user?.role === 'staff' || user?.role === 'coordinator' || user?.role === 'super_admin',
        isStudent: user?.role === 'student',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

