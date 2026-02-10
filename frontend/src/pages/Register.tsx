import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input, Card } from '../components/UI';
import api from '../services/api';
import { AxiosError } from 'axios';

interface FieldErrors {
  email?: string;
  username?: string;
  password?: string;
  general?: string;
}

export const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Проверяем, что все поля заполнены правильно
  const validateForm = (): boolean => {
    const newErrors: FieldErrors = {};

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      newErrors.email = 'Email обязателен';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Некорректный формат email';
    }

    // Имя — только латиница
    const usernameRegex = /^[a-zA-Z]+$/;
    if (!username) {
      newErrors.username = 'Имя пользователя обязательно';
    } else if (!usernameRegex.test(username)) {
      newErrors.username = 'Разрешены только латинские буквы';
    }

    // Пароль — минимум 8 символов, должна быть цифра и спецсимвол
    if (!password) {
      newErrors.password = 'Пароль обязателен';
    } else if (password.length < 8) {
      newErrors.password = 'Пароль должен быть минимум 8 символов';
    } else if (!/\d/.test(password)) {
      newErrors.password = 'Пароль должен содержать хотя бы одну цифру';
    } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      newErrors.password = 'Пароль должен содержать хотя бы один спецсимвол (!@#$%^&*(),.?":{}|<>)';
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
      await api.post('/auth/register', {
        username,
        email,
        password
      });
      navigate('/login');
    } catch (err) {
      const error = err as AxiosError<any>;
      const detail = error.response?.data?.detail;
      
      // Разбираем ошибки от сервера и показываем рядом с нужным полем
      if (Array.isArray(detail)) {
        const serverErrors: FieldErrors = {};
        detail.forEach((e: any) => {
          const field = e.loc?.[1];
          if (field === 'email') serverErrors.email = e.msg;
          else if (field === 'username') serverErrors.username = e.msg;
          else if (field === 'password') serverErrors.password = e.msg;
          else serverErrors.general = e.msg;
        });
        setErrors(serverErrors);
      } else if (typeof detail === 'string') {
        if (detail.toLowerCase().includes('email')) {
          setErrors({ email: detail });
        } else if (detail.toLowerCase().includes('имен')) {
          setErrors({ username: detail });
        } else {
          setErrors({ general: detail });
        }
      } else {
        setErrors({ general: 'Не удалось зарегистрироваться' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Создать аккаунт</h1>
          <p className="text-gray-500 mt-2">Присоединяйтесь, чтобы создавать доски</p>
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
            label="Имя пользователя"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) setErrors(prev => ({ ...prev, username: undefined }));
            }}
            placeholder="Только латиница"
            error={errors.username}
          />
          
          <Input
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
            }}
            placeholder="Мин. 8 символов, цифры и спецсимволы"
            error={errors.password}
          />

          {errors.general && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">
              {errors.general}
            </div>
          )}

          <Button type="submit" className="w-full" isLoading={loading}>
            Зарегистрироваться
          </Button>

          <p className="text-center text-sm text-gray-600">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Войти
            </Link>
          </p>
        </form>
      </Card>
    </div>
  );
};
