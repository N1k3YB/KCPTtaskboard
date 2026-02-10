# API Документация - KCPT TaskBoard Backend

## Общая информация

- **Base URL**: `http://localhost:8000/api/v1`
- **WebSocket URL**: `ws://localhost:8000/ws/{board_id}`
- **Формат данных**: JSON
- **Аутентификация**: Bearer Token (JWT)

### Обязательные заголовки

| Заголовок | Описание |
|-----------|----------|
| `Authorization` | `Bearer {token}` - JWT токен авторизации |
| `ClientId` | Логин пользователя (username) |
| `Content-Type` | `application/json` для большинства запросов |

---

## Аутентификация

### POST /auth/register
Регистрация нового пользователя.

**Request Body:**
```json
{
  "email": "user@example.com",
  "username": "JohnDoe",
  "password": "SecurePass123!"
}
```

**Валидация:**
- `email` - валидный email адрес
- `username` - только латинские буквы (a-zA-Z)
- `password` - минимум 8 символов, должен содержать цифры и спецсимволы

**Response (200):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "JohnDoe",
  "is_active": true
}
```

**Ошибки:**
- `400` - Пользователь с таким email/username уже существует
- `422` - Ошибка валидации

---

### POST /auth/login
Авторизация пользователя.

**Content-Type:** `application/x-www-form-urlencoded`

**Request Body:**
```
username=user@example.com&password=SecurePass123!
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user_id": 1,
  "username": "JohnDoe"
}
```

**Ошибки:**
- `401` - Неверный email или пароль

---

### GET /auth/me
Получить данные текущего пользователя.

**Headers:** `Authorization: Bearer {token}`

**Response (200):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "JohnDoe",
  "is_active": true
}
```

---

## Доски

### GET /boards
Получить список досок текущего пользователя (собственные + с доступом).

**Headers:** `Authorization: Bearer {token}`

**Response (200):**
```json
[
  {
    "id": 1,
    "title": "Моя доска",
    "description": "Описание",
    "is_public": false,
    "owner_id": 1,
    "public_hash": "abc123-uuid",
    "created_at": "2024-01-01T12:00:00",
    "updated_at": "2024-01-01T12:00:00",
    "likes_count": 5
  }
]
```

---

### GET /boards/public
Получить список публичных досок.

**Query Parameters:**
| Параметр | Тип | По умолчанию | Описание |
|----------|-----|--------------|----------|
| `skip` | int | 0 | Пропустить N записей |
| `limit` | int | 100 | Максимум записей (1-100) |
| `sort_by_likes` | bool | false | Сортировать по лайкам |

**Response (200):**
```json
[
  {
    "id": 1,
    "title": "Публичная доска",
    "description": "Описание",
    "is_public": true,
    "owner_id": 2,
    "owner_username": "JaneDoe",
    "public_hash": "def456-uuid",
    "created_at": "2024-01-01T12:00:00",
    "updated_at": "2024-01-01T12:00:00",
    "likes_count": 10,
    "is_liked": true
  }
]
```

---

### POST /boards
Создать новую доску.

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "title": "Новая доска",
  "description": "Описание доски",
  "is_public": false
}
```

**Response (200):**
```json
{
  "id": 1,
  "title": "Новая доска",
  "description": "Описание доски",
  "is_public": false,
  "owner_id": 1,
  "public_hash": "generated-uuid",
  "created_at": "2024-01-01T12:00:00",
  "updated_at": "2024-01-01T12:00:00",
  "objects": [],
  "likes_count": 0
}
```

---

### GET /board/{hash}
Получить доску по публичному хешу.

**Доступ:**
- Публичные доски - доступны всем (включая гостей)
- Приватные доски - только владельцу и приглашённым

**Response (200):**
```json
{
  "id": 1,
  "title": "Доска",
  "description": "Описание",
  "is_public": true,
  "owner_id": 1,
  "public_hash": "abc123-uuid",
  "created_at": "2024-01-01T12:00:00",
  "updated_at": "2024-01-01T12:00:00",
  "objects": [
    {
      "id": "obj-uuid",
      "board_id": 1,
      "type": "rect",
      "x": 100,
      "y": 200,
      "width": 150,
      "height": 100,
      "rotation": 0,
      "content": null,
      "properties": {"fill": "#3b82f6", "stroke": "#2563eb"},
      "z_index": 0
    }
  ],
  "shared_with": [],
  "likes_count": 5
}
```

**Ошибки:**
- `403` - Доступ запрещён (приватная доска)
- `404` - Доска не найдена

---

### PUT /boards/{board_id}
Обновить доску. Только для владельца.

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "title": "Новое название",
  "description": "Новое описание",
  "is_public": true
}
```

**Response (200):** Обновлённая доска

---

### DELETE /boards/{board_id}
Удалить доску. Только для владельца.

**Headers:** `Authorization: Bearer {token}`

**Response (200):**
```json
{"message": "Board deleted"}
```

---

### POST /boards/{board_id}/share
Предоставить доступ к доске по email.

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "email": "friend@example.com",
  "can_edit": true
}
```

**Response (200):**
```json
{
  "id": 1,
  "board_id": 1,
  "user_id": 2,
  "can_edit": true
}
```

**Ошибки:**
- `404` - Пользователь с таким email не найден

---

### POST /boards/{board_id}/like
Поставить/убрать лайк доске.

**Headers:** `Authorization: Bearer {token}`

**Response (200):**
```json
{
  "liked": true,
  "likes_count": 6
}
```

---

## WebSocket API

### Подключение
```
ws://localhost:8000/ws/{board_id}?token={jwt_token}
```

При подключении без токена - гостевой режим (только просмотр публичных досок).

### Формат сообщений
```json
{
  "type": "MESSAGE_TYPE",
  "data": { ... },
  "user": "username"
}
```

### Типы сообщений

#### От сервера к клиенту

| Тип | Описание |
|-----|----------|
| `INITIAL_STATE` | Начальное состояние доски при подключении |
| `OBJECT_CREATED` | Объект создан другим пользователем |
| `OBJECT_UPDATED` | Объект обновлён |
| `OBJECT_DELETED` | Объект удалён |
| `OBJECT_FOCUSED` | Объект взят в фокус другим пользователем |
| `OBJECT_UNFOCUSED` | Фокус снят с объекта |
| `OBJECT_DRAG_PREVIEW` | Превью перетаскивания (позиция объекта) |

#### От клиента к серверу

| Тип | Описание |
|-----|----------|
| `CREATE_OBJECT` | Создать объект |
| `UPDATE_OBJECT` | Обновить объект |
| `DELETE_OBJECT` | Удалить объект |
| `FOCUS` | Взять объект в фокус |
| `UNFOCUS` | Снять фокус с объекта |
| `DRAG_PREVIEW` | Отправить превью перетаскивания |

### Примеры сообщений

**INITIAL_STATE (от сервера):**
```json
{
  "type": "INITIAL_STATE",
  "data": {
    "can_edit": true,
    "objects": [...]
  }
}
```

**CREATE_OBJECT (от клиента):**
```json
{
  "type": "CREATE_OBJECT",
  "data": {
    "id": "uuid",
    "type": "rect",
    "x": 100,
    "y": 200,
    "width": 150,
    "height": 100,
    "rotation": 0,
    "properties": {"fill": "#3b82f6"},
    "z_index": 0
  }
}
```

**FOCUS (от клиента):**
```json
{
  "type": "FOCUS",
  "data": {"id": "object-uuid"}
}
```

**OBJECT_FOCUSED (от сервера):**
```json
{
  "type": "OBJECT_FOCUSED",
  "data": {"id": "object-uuid"},
  "user": "JohnDoe"
}
```

---

## Типы объектов на холсте

| Тип | Описание | Особые свойства |
|-----|----------|-----------------|
| `text` | Текст | `content`, `properties.fontSize`, `properties.fill` |
| `rect` | Прямоугольник | `properties.fill`, `properties.stroke` |
| `circle` | Круг/Эллипс | `properties.fill`, `properties.stroke` |
| `line` | Линия | `properties.stroke`, `properties.strokeWidth` |
| `image` | Изображение | `content` (URL изображения) |

---

## Размеры холста

- Ширина: **1600px**
- Высота: **900px**

Все объекты должны находиться в пределах холста.

---

## Логика фокуса

1. При начале редактирования объекта (клик, перетаскивание, resize) пользователь отправляет `FOCUS`
2. Сервер проверяет, не занят ли объект другим пользователем
3. Если объект свободен - фокус устанавливается, всем рассылается `OBJECT_FOCUSED`
4. Другие пользователи видят выделение объекта и имя редактирующего
5. Изменения объекта видны другим только после `UNFOCUS`
6. При `UNFOCUS` отправляется финальный `UPDATE_OBJECT` с изменениями
