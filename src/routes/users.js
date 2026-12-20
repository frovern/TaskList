const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  const result = await pool.query(
    'SELECT id, email, role, created_at AS "createdAt" FROM users ORDER BY id'
  );
  res.json(result.rows);
});

module.exports = router;
