# TaskList API — список задач

REST API личного планировщика: пользователь записывает задачи, раскладывает их по категориям и отмечает выполненные. Администратор может смотреть список всех пользователей.

**Стек:** JavaScript, Node.js, Express, PostgreSQL, JWT-авторизация.

## Роли

| Роль | Что можно |
|------|-----------|
| user | Работает только со своими данными: создаёт, смотрит, изменяет и удаляет свои задачи и категории. Чужие данные не видит. |
| admin | Всё, что может user, а также смотрит список всех пользователей. |

## Быстрый старт

Нужны: Node.js и PostgreSQL.

1. Установи зависимости:
   ```bash
   npm install
   ```
2. Запусти PostgreSQL (на macOS через Homebrew):
   ```bash
   brew services start postgresql
   ```
3. Создай базу и таблицы:
   ```bash
   createdb tasklist
   psql -d tasklist -f schema.sql
   psql -d tasklist -c "\dt"   # проверить, что таблицы созданы
   ```
   Чтобы пересоздать базу с нуля, сначала выполни `dropdb --if-exists tasklist`.
4. Настрой переменные окружения: создай файл `.env` по образцу `.env.example` (порт, параметры подключения к БД, секрет для JWT). Файл `.env` в репозиторий не загружай.
5. Запусти сервер:
   ```bash
   npm start
   ```

### Как сделать пользователя администратором

После регистрации обнови роль в базе:

```bash
psql -d tasklist -c "UPDATE users SET role='admin' WHERE email='admin@test.com';"
```

## Адреса API

Для всех адресов, кроме регистрации и входа, нужен JWT-токен, который возвращает `POST /api/auth/login`. Передавай его в заголовке `Authorization: Bearer <токен>`.

| Метод | Адрес | Что делает |
|-------|-------|------------|
| POST | /api/auth/register | регистрация нового пользователя |
| POST | /api/auth/login | вход, возвращает JWT-токен |
| GET | /api/tasks?status=todo&categoryId=2&page=1&limit=10 | список своих задач с фильтрами и пагинацией |
| GET | /api/tasks/:id | одна задача по id |
| POST | /api/tasks | создать задачу |
| PATCH | /api/tasks/:id | изменить задачу |
| DELETE | /api/tasks/:id | удалить задачу |
| GET | /api/categories | список своих категорий |
| POST | /api/categories | создать категорию |
| PATCH | /api/categories/:id | переименовать категорию |
| DELETE | /api/categories/:id | удалить категорию |
| GET | /api/categories/:id/tasks | задачи одной категории |
| GET | /api/users | список всех пользователей (только admin) |

## Модель данных

| Сущность | Поля |
|----------|------|
| users | id, email (уникальный), password_hash, role (`user` / `admin`, по умолчанию `user`), created_at |
| categories | id, name, user_id → users.id |
| tasks | id, title, description, status (`todo` / `in_progress` / `done`, по умолчанию `todo`), due_date, category_id → categories.id, user_id → users.id, created_at |

**Связи** (все «один ко многим»): пользователь — категории, пользователь — задачи, категория — задачи.

## Проверка в Postman

Коллекция запросов лежит в папке `postman/` (регистрация, вход, создание категорий и задач, получение задач с фильтрами, обновление, удаление). Чтобы запустить: импортируй файл коллекции в Postman, выполни запрос входа и подставь полученный токен в авторизацию.
