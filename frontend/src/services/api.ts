import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

// Читаем содержимое токена, чтобы достать имя пользователя
const parseJwt = (token: string): { sub?: string } | null => {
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

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Перед каждым запросом автоматически добавляем токен авторизации
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      
      // Достаём имя пользователя из токена
      const payload = parseJwt(token);
      if (payload?.sub) {
        config.headers.ClientId = payload.sub;
      } else {
        config.headers.ClientId = 'user';
      }
    } else {
      config.headers.ClientId = 'user';
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Если сервер ответил «не авторизован» — выкидываем на страницу входа
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
         localStorage.removeItem('token');
         window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
