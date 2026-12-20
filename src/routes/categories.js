const express = require('express');
const pool = require('../db');
const { parsePositiveInt, validateCategory } = require('../validators');

const router = express.Router();

const TASK_FIELDS = `
  id, title, description, status,
  to_char(due_date, 'YYYY-MM-DD') AS "dueDate",
  category_id AS "categoryId",
  created_at AS "createdAt"`;

router.get('/', async (req, res) => {
  const result = await pool.query(
    'SELECT id, name FROM categories WHERE user_id = $1 ORDER BY name, id',
    [req.user.id]
  );
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { errors, name } = validateCategory(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  const result = await pool.query(
    'INSERT INTO categories (name, user_id) VALUES ($1, $2) RETURNING id, name',
    [name, req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

router.patch('/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const { errors, name } = validateCategory(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  const result = await pool.query(
    'UPDATE categories SET name = $1 WHERE id = $2 AND user_id = $3 RETURNING id, name',
    [name, id, req.user.id]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Категория не найдена' });

  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const result = await pool.query('DELETE FROM categories WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'Категория не найдена' });

  res.status(204).send();
});

router.get('/:id/tasks', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const category = await pool.query('SELECT id FROM categories WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (category.rowCount === 0) return res.status(404).json({ error: 'Категория не найдена' });

  const result = await pool.query(
    `SELECT ${TASK_FIELDS} FROM tasks
     WHERE category_id = $1 AND user_id = $2
     ORDER BY created_at DESC, id DESC`,
    [id, req.user.id]
  );
  res.json(result.rows);
});

module.exports = router;
