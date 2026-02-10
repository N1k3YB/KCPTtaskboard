import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';
import type { User } from '../types';
import { useNavigate } from 'react-router-dom';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, userData: { id: number; username: string; email?: string }) => void;
  logout: () => void;
  loading: boolean;
}

// Читаем содержимое токена (просто разбираем, без проверки подлинности)
const parseJwt = (token: string): { sub?: string; exp?: number } | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

// Проверяем, не истёк ли срок действия токена
const isTokenExpired = (token: string): boolean => {
  const payload = parseJwt(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');

      if (token && !isTokenExpired(token)) {
        try {
          // Узнаём имя пользователя из токена
          const payload = parseJwt(token);
          const username = payload?.sub;
          
          if (username) {
            // Загружаем полные данные пользователя с сервера
            const response = await api.get('/auth/me');
            const userData = response.data;
            
            setUser({
              id: userData.id,
              username: userData.username,
              email: userData.email,
              is_active: userData.is_active
            });
            setIsAuthenticated(true);
          }
        } catch (e) {
          console.error("Failed to fetch user data", e);
          localStorage.removeItem('token');
        }
      } else if (token) {
        // Токен просрочен — удаляем
        localStorage.removeItem('token');
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = (token: string, userData: { id: number; username: string; email?: string }) => {
    localStorage.setItem('token', token);
    
    const userObj: User = {
        id: userData.id,
        username: userData.username,
        email: userData.email || '',
        is_active: true
    };
    
    setIsAuthenticated(true);
    setUser(userObj);
    navigate('/');
  };

  const logout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
