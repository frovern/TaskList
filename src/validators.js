const STATUSES = ['todo', 'in_progress', 'done'];

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidEmail(value) {
  return typeof value === 'string' && value.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parsePositiveInt(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
}

function validateRegister(body) {
  const errors = [];
  if (!body || typeof body !== 'object') return ['Тело запроса должно быть JSON-объектом'];
  if (!isValidEmail(body.email)) errors.push('email: укажите корректный email');
  if (typeof body.password !== 'string' || body.password.length < 6 || body.password.length > 72) {
    errors.push('password: от 6 до 72 символов');
  }
  return errors;
}

function validateCategory(body) {
  if (!body || typeof body !== 'object') return { errors: ['Тело запроса должно быть JSON-объектом'] };
  if (typeof body.name !== 'string' || body.name.trim() === '') {
    return { errors: ['name: обязательная непустая строка'] };
  }
  if (body.name.trim().length > 100) return { errors: ['name: не длиннее 100 символов'] };
  return { errors: [], name: body.name.trim() };
}

function validateTask(body, partial) {
  const errors = [];
  const values = {};
  if (!body || typeof body !== 'object') {
    return { errors: ['Тело запроса должно быть JSON-объектом'], values };
  }

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      errors.push('title: обязательная непустая строка');
    } else if (body.title.trim().length > 200) {
      errors.push('title: не длиннее 200 символов');
    } else {
      values.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== 'string') {
      errors.push('description: должна быть строкой');
    } else {
      values.description = body.description;
    }
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push(`status: одно из ${STATUSES.join(', ')}`);
    } else {
      values.status = body.status;
    }
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate !== null && !isValidDate(body.dueDate)) {
      errors.push('dueDate: дата в формате ГГГГ-ММ-ДД (например 2026-12-31) или null');
    } else {
      values.dueDate = body.dueDate;
    }
  }

  if (body.categoryId !== undefined) {
    if (body.categoryId !== null && !(Number.isInteger(body.categoryId) && body.categoryId > 0)) {
      errors.push('categoryId: положительное целое число или null');
    } else {
      values.categoryId = body.categoryId;
    }
  }

  if (partial && errors.length === 0 && Object.keys(values).length === 0) {
    errors.push('Передайте хотя бы одно поле для изменения');
  }

  return { errors, values };
}

module.exports = {
  STATUSES,
  parsePositiveInt,
  validateRegister,
  validateCategory,
  validateTask,
};
