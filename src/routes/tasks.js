const express = require('express');
const pool = require('../db');
const { STATUSES, parsePositiveInt, validateTask } = require('../validators');

const router = express.Router();

const TASK_FIELDS = `
  id, title, description, status,
  to_char(due_date, 'YYYY-MM-DD') AS "dueDate",
  category_id AS "categoryId",
  created_at AS "createdAt"`;

const COLUMNS = {
  title: 'title',
  description: 'description',
  status: 'status',
  dueDate: 'due_date',
  categoryId: 'category_id',
};

async function categoryBelongsToUser(categoryId, userId) {
  const result = await pool.query('SELECT 1 FROM categories WHERE id = $1 AND user_id = $2', [
    categoryId,
    userId,
  ]);
  return result.rowCount > 0;
}

router.get('/', async (req, res) => {
  const { status } = req.query;
  const errors = [];

  if (status !== undefined && !STATUSES.includes(status)) {
    errors.push(`status: одно из ${STATUSES.join(', ')}`);
  }

  let categoryId;
  if (req.query.categoryId !== undefined) {
    categoryId = parsePositiveInt(req.query.categoryId);
    if (categoryId === null) errors.push('categoryId: положительное целое число');
  }

  let page = 1;
  if (req.query.page !== undefined) {
    page = parsePositiveInt(req.query.page);
    if (page === null) errors.push('page: положительное целое число');
  }

  let limit = 10;
  if (req.query.limit !== undefined) {
    limit = parsePositiveInt(req.query.limit);
    if (limit === null || limit > 50) errors.push('limit: целое число от 1 до 50');
  }

  if (errors.length > 0) return res.status(400).json({ errors });

  const where = ['user_id = $1'];
  const params = [req.user.id];
  if (status !== undefined) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (categoryId !== undefined) {
    params.push(categoryId);
    where.push(`category_id = $${params.length}`);
  }
  const whereSql = where.join(' AND ');

  const countResult = await pool.query(`SELECT COUNT(*) FROM tasks WHERE ${whereSql}`, params);
  const total = Number(countResult.rows[0].count);

  const offset = (page - 1) * limit;
  const dataResult = await pool.query(
    `SELECT ${TASK_FIELDS} FROM tasks
     WHERE ${whereSql}
     ORDER BY created_at DESC, id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.json({
    data: dataResult.rows,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

router.get('/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const result = await pool.query(
    `SELECT ${TASK_FIELDS} FROM tasks WHERE id = $1 AND user_id = $2`,
    [id, req.user.id]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Задача не найдена' });

  res.json(result.rows[0]);
});

router.post('/', async (req, res) => {
  const { errors, values } = validateTask(req.body, false);
  if (errors.length > 0) return res.status(400).json({ errors });

  if (values.categoryId != null && !(await categoryBelongsToUser(values.categoryId, req.user.id))) {
    return res.status(400).json({ errors: ['categoryId: категория не найдена'] });
  }

  const result = await pool.query(
    `INSERT INTO tasks (title, description, status, due_date, category_id, user_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${TASK_FIELDS}`,
    [
      values.title,
      values.description ?? null,
      values.status ?? 'todo',
      values.dueDate ?? null,
      values.categoryId ?? null,
      req.user.id,
    ]
  );

  res.status(201).json(result.rows[0]);
});


router.patch('/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const { errors, values } = validateTask(req.body, true);
  if (errors.length > 0) return res.status(400).json({ errors });

  if (values.categoryId != null && !(await categoryBelongsToUser(values.categoryId, req.user.id))) {
    return res.status(400).json({ errors: ['categoryId: категория не найдена'] });
  }

  const sets = [];
  const params = [];
  for (const [key, value] of Object.entries(values)) {
    params.push(value);
    sets.push(`${COLUMNS[key]} = $${params.length}`);
  }
  params.push(id, req.user.id);

  const result = await pool.query(
    `UPDATE tasks SET ${sets.join(', ')}
     WHERE id = $${params.length - 1} AND user_id = $${params.length}
     RETURNING ${TASK_FIELDS}`,
    params
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Задача не найдена' });

  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id должен быть положительным числом' });

  const result = await pool.query('DELETE FROM tasks WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'Задача не найдена' });

  res.status(204).send();
});

module.exports = router;
