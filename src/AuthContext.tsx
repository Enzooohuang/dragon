import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthStatusType } from './enums/AuthStatusType';

interface AuthContextType {
  status: AuthStatusType;
  user: any | null;
  checkAuth: () => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  signup: (data: {
    email: string;
    password: string;
    username: string;
  }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [status, setStatus] = useState<AuthStatusType>(AuthStatusType.CHECKING);
  const [user, setUser] = useState<any | null>(null);
  const navigate = useNavigate();

  const checkAuth = async () => {
    setStatus(AuthStatusType.CHECKING);
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/userauth-api/check-session/',
        {
          method: 'GET',
          credentials: 'include',
        },
      );
      const data = await response.json();
      if (response.ok && data.authenticated) {
        setUser(data.user);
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
    const response = await fetch(
      'http://127.0.0.1:8000/userauth-api/email-login/',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(credentials),
      },
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Login failed');
    await checkAuth();
  };

  const signup = async (data: {
    email: string;
    password: string;
    username: string;
  }) => {
    const response = await fetch('http://127.0.0.1:8000/userauth-api/signup/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // CRITICAL: Include cookies
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Signup failed');
    await checkAuth();
  };

  const logout = async () => {
    await fetch('http://127.0.0.1:8000/userauth-api/logout/', {
      method: 'POST',
      credentials: 'include', // CRITICAL: Include cookies
    });
    setUser(null);
    setStatus(AuthStatusType.UNAUTHENTICATED);
  };

  const loginWithGoogle = async () => {
    // Redirect to Django's Google OAuth URL
    try {
      // Get Google auth URL
      const response = await fetch(
        'http://127.0.0.1:8000/userauth-api/google-auth/',
        {
          credentials: 'include', // Important for cookies
        },
      );
      const data = await response.json();

      // Redirect to Google OAuth
      window.location.href = `http://127.0.0.1:8000${data.google_auth_url}`;
    } catch (error) {
      console.error('Google sign-in failed:', error);
    }
  };

  useEffect(() => {
    // check cache
    checkAuth();
  }, []);

  // Handle post-login redirects
  useEffect(() => {
    if (status === AuthStatusType.AUTHENTICATED && user) {
      const redirectTo = localStorage.getItem('postLoginRedirect');
      if (redirectTo) {
        localStorage.removeItem('postLoginRedirect');
        navigate(redirectTo);
      }
    }
  }, [status, user, navigate]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        checkAuth,
        login,
        signup,
        loginWithGoogle,
        logout,
      }}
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
