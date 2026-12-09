import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Customer {
  id: string;
  email: string;
  name: string | null;
  role?: string;
  created_at: string;
}

interface AuthContextType {
  customer: Customer | null;
  loading: boolean;
  isAdmin: boolean;
  checkAuth: () => Promise<Customer | null>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAuth = async (): Promise<Customer | null> => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setCustomer(data);
        return data;
      } else {
        setCustomer(null);
        return null;
      }
    } catch (err) {
      console.error('Failed to fetch auth state:', err);
      setCustomer(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        setCustomer(data);
        return { success: true };
      }
      return { success: false, error: data.error || 'Invalid credentials' };
    } catch (err) {
      return { success: false, error: 'Network error occurred' };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setCustomer(null);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const isAdmin = customer?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{ customer, loading, isAdmin, checkAuth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
