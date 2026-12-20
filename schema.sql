-- Запуск: psql -U postgres -d tasklist -f schema.sql

DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id      SERIAL PRIMARY KEY,
  name    VARCHAR(100) NOT NULL,
  user_id INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      VARCHAR(20)  NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  due_date    DATE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);
