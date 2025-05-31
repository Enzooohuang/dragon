import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthStatusType } from './enums/AuthStatusType';
import axios from 'axios';

interface AuthContextType {
  status: AuthStatusType;
  user: any | null;
  checkAuth: () => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  signup: (data: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [status, setStatus] = useState<AuthStatusType>(AuthStatusType.CHECKING);
  const [user, setUser] = useState<any | null>(null);

  const checkAuth = async () => {
    setStatus(AuthStatusType.CHECKING);
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        setStatus(AuthStatusType.AUTHENTICATED);
      } else {
        setUser(null);
        setStatus(AuthStatusType.UNAUTHENTICATED);
      }
    } catch (err) {
      setUser(null);
      setStatus(AuthStatusType.UNAUTHENTICATED);
    }
  };

  const login = async (credentials: { email: string; password: string }) => {
    // Use axios for the login request
    // (Make sure to import axios at the top of the file: import axios from 'axios';)
    const res = await axios.post(
      'http://127.0.0.1:8000/userauth-api/email-login/',
      credentials,
      {
        headers: { 'Content-Type': 'application/json' },
        // withCredentials: true, // Uncomment if you need to send cookies
      },
    );
    if (res.status !== 200) throw new Error('Login failed');
    await checkAuth();
  };

  const signup = async (data: {
    email: string;
    password: string;
    name?: string;
  }) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Signup failed');
    await checkAuth();
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setStatus(AuthStatusType.UNAUTHENTICATED);
  };

  useEffect(() => {
    // check cache
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{ status, user, checkAuth, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
