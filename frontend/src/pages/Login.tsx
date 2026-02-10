import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Card } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { AxiosError } from 'axios';

interface FieldErrors {
  email?: string;
  password?: string;
  general?: string;
}

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  // Проверяем, что поля заполнены корректно
  const validateForm = (): boolean => {
    const newErrors: FieldErrors = {};

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      newErrors.email = 'Email обязателен';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Некорректный формат email';
    }

    if (!password) {
      newErrors.password = 'Пароль обязателен';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);

      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      const { access_token, user_id, username } = response.data;
      
      login(access_token, { id: user_id, username, email });
    } catch (err) {
      const error = err as AxiosError<{detail: string}>;
      const detail = error.response?.data?.detail;
      
      // Показываем ошибку рядом с нужным полем
      if (detail) {
        if (detail.toLowerCase().includes('email')) {
          setErrors({ email: detail });
        } else if (detail.toLowerCase().includes('парол')) {
          setErrors({ password: detail });
        } else {
          setErrors({ general: detail });
        }
      } else {
        setErrors({ general: 'Не удалось войти' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">С возвращением</h1>
          <p className="text-gray-500 mt-2">Войдите в свой аккаунт</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
            }}
            placeholder="Введите ваш email"
            error={errors.email}
          />
          
          <Input
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
            }}
            placeholder="Введите пароль"
            error={errors.password}
          />

          {errors.general && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">
              {errors.general}
            </div>
          )}

          <Button type="submit" className="w-full" isLoading={loading}>
            Войти
          </Button>

          <p className="text-center text-sm text-gray-600">
            Нет аккаунта?{' '}
            <Link to="/register" className="text-primary hover:underline font-medium">
              Зарегистрироваться
            </Link>
          </p>
        </form>
      </Card>
    </div>
  );
};
