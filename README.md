# KCPT TaskBoard

Интерактивное веб-приложение для создания и совместного редактирования досок в реальном времени.

## Возможности

- Регистрация и авторизация пользователей
- Создание и редактирование досок
- Совместная работа в реальном времени через WebSocket
- Размещение объектов: текст, изображения, прямоугольники, круги, линии
- Вращение, перемещение и изменение размеров объектов
- Система фокуса - объект может редактировать только один пользователь
- Публичные и приватные доски
- Приглашение пользователей по email
- Лайки публичных досок
- Фильтрация по количеству лайков

## Технологии

### Backend
- **FastAPI** - веб-фреймворк
- **SQLAlchemy** - ORM
- **SQLite** - база данных
- **WebSocket** - реальное время
- **JWT** - аутентификация
- **Pydantic** - валидация данных

### Frontend
- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик
- **Tailwind CSS** - стили
- **Konva.js** - canvas графика
- **React Router** - маршрутизация
- **Axios** - HTTP клиент

## Структура проекта

```
KCPTBack/
├── backend/
│   ├── main.py              # Точка входа FastAPI
│   ├── requirements.txt     # Python зависимости
│   ├── database.db          # SQLite база данных
│   ├── API.md               # Документация API
│   └── src/
│       ├── core/
│       │   ├── config/      # Настройки приложения
│       │   ├── database/    # Подключение к БД
│       │   └── security/    # JWT, хеширование паролей
│       ├── models/          # SQLAlchemy модели
│       │   ├── user.py
│       │   └── board.py
│       ├── schemas/         # Pydantic схемы
│       │   ├── user.py
│       │   ├── board.py
│       │   └── token.py
│       └── modules/
│           ├── auth/        # Аутентификация
│           │   ├── register/
│           │   ├── login/
│           │   └── deps.py
│           ├── boards/      # CRUD досок
│           │   ├── create_board/
│           │   ├── get_boards/
│           │   ├── get_board_by_hash/
│           │   ├── update_board/
│           │   ├── delete_board/
│           │   ├── share_board/
│           │   ├── like_board/
│           │   └── public_boards/
│           └── websockets/  # WebSocket
│               ├── endpoint/
│               └── manager/
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── index.html
│   ├── dist/                # Собранное приложение
│   └── src/
│       ├── main.tsx         # Точка входа React
│       ├── App.tsx          # Главный компонент
│       ├── index.css        # Глобальные стили
│       ├── types/           # TypeScript типы
│       ├── context/         # React контексты
│       │   └── AuthContext.tsx
│       ├── hooks/           # Кастомные хуки
│       │   └── useBoardSocket.ts
│       ├── services/        # API сервисы
│       │   └── api.ts
│       ├── components/      # Компоненты
│       │   ├── UI.tsx
│       │   ├── Toolbar.tsx
│       │   ├── ShareModal.tsx
│       │   └── Canvas/
│       │       └── BoardCanvas.tsx
│       └── pages/           # Страницы
│           ├── Login.tsx
│           ├── Register.tsx
│           ├── Dashboard.tsx
│           └── Board.tsx
│
└── README.md
```

## Установка и запуск

### Требования

- Python 3.10+
- Node.js 18+
- npm или pnpm

### Backend

```bash
# Перейти в папку backend
cd backend

# Создать виртуальное окружение
python -m venv venv

# Активировать (Windows)
venv\Scripts\activate

# Активировать (Linux/Mac)
source venv/bin/activate

# Установить зависимости
pip install -r requirements.txt

# Запустить сервер
python main.py
# или
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Сервер будет доступен по адресу: http://localhost:8000

Документация API (Swagger): http://localhost:8000/docs

### Frontend

```bash
# Перейти в папку frontend
cd frontend

# Установить зависимости
npm install
# или
pnpm install

# Запустить в режиме разработки
npm run dev

# Собрать для продакшена
npm run build

# Предпросмотр билда
npm run preview
```

Приложение будет доступно по адресу: http://localhost:5173

### Продакшен деплой

1. Собрать фронтенд:
```bash
cd frontend
npm run build
```

2. Скопировать содержимое `frontend/dist/` на веб-сервер (nginx, apache)

3. Запустить бэкенд:
```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

4. Настроить nginx для проксирования:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # WebSocket
    location /ws/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Конфигурация

### Backend (backend/src/core/config/__init__.py)

| Параметр | Описание | По умолчанию |
|----------|----------|--------------|
| `DATABASE_URL` | URL базы данных | `sqlite:///./database.db` |
| `SECRET_KEY` | Секретный ключ для JWT | (генерируется) |
| `ALGORITHM` | Алгоритм JWT | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Время жизни токена | `30` |

### Frontend (frontend/src/services/api.ts)

| Параметр | Описание | По умолчанию |
|----------|----------|--------------|
| `API_URL` | URL бэкенда | `http://localhost:8000/api/v1` |

## API Документация

Полная документация API находится в файле [backend/API.md](backend/API.md)

### Основные эндпоинты

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| POST | `/api/v1/auth/register` | Регистрация |
| POST | `/api/v1/auth/login` | Авторизация |
| GET | `/api/v1/auth/me` | Текущий пользователь |
| GET | `/api/v1/boards` | Мои доски |
| GET | `/api/v1/boards/public` | Публичные доски |
| POST | `/api/v1/boards` | Создать доску |
| GET | `/api/v1/board/{hash}` | Получить доску по хешу |
| PUT | `/api/v1/boards/{id}` | Обновить доску |
| DELETE | `/api/v1/boards/{id}` | Удалить доску |
| POST | `/api/v1/boards/{id}/share` | Поделиться доской |
| POST | `/api/v1/boards/{id}/like` | Лайкнуть доску |

### WebSocket

Подключение: `ws://localhost:8000/ws/{board_id}?token={jwt_token}`

## Правила работы с холстом

- Размер холста: **1600 x 900 пикселей**
- Объекты не могут выходить за границы холста
- Фокус объекта блокирует его редактирование другими пользователями
- Изменения применяются только после снятия фокуса
- Соотношение сторон сохраняется только для изображений

## Хранение данных

В браузере хранится только **JWT токен** в localStorage.

Все данные пользователя хранятся на сервере.

## Лицензия

MIT
