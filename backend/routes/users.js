const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

router.get('/', (req, res) => {
  const db = req.db;
  const { role, class_name } = req.query;
  let query = 'SELECT id, username, name, role, class_name, created_at FROM users WHERE 1=1';
  const params = [];

  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }
  if (class_name) {
    query += ' AND class_name = ?';
    params.push(class_name);
  }

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const row = db.prepare('SELECT id, username, name, role, class_name, created_at FROM users WHERE id = ?').get(id);
  
  if (!row) {
    return res.status(404).json({ message: '用户不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { username, password, name, role, class_name } = req.body;
  
  if (!username || !password || !name || !role) {
    return res.status(400).json({ message: '必填字段不能为空' });
  }

  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  
  if (existingUser) {
    return res.status(400).json({ message: '用户名已存在' });
  }

  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);

  const result = db.prepare(
    'INSERT INTO users (username, password, name, role, class_name) VALUES (?, ?, ?, ?, ?)'
  ).run(username, hashedPassword, name, role, class_name || null);

  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '用户创建成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { name, class_name, password } = req.body;
  
  if (!name) {
    return res.status(400).json({ message: '姓名不能为空' });
  }

  let query = 'UPDATE users SET name = ?, class_name = ?';
  const params = [name, class_name || null];

  if (password) {
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);
    query += ', password = ?';
    params.push(hashedPassword);
  }

  query += ' WHERE id = ?';
  params.push(id);

  const result = db.prepare(query).run(...params);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '用户不存在' });
  }
  
  db.save();
  res.json({ message: '用户更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '用户不存在' });
  }
  
  db.save();
  res.json({ message: '用户删除成功' });
});

module.exports = router;
