const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

router.post('/login', (req, res) => {
  const db = req.db;
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ message: '用户名和密码不能为空' });
  }

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (!row) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }

  const isPasswordValid = bcrypt.compareSync(password, row.password);
  if (!isPasswordValid) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }

  const user = {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    class_name: row.class_name
  };

  res.json({ message: '登录成功', user });
});

router.post('/register', (req, res) => {
  const db = req.db;
  const { username, password, name, role, class_name } = req.body;
  
  if (!username || !password || !name || !role) {
    return res.status(400).json({ message: '必填字段不能为空' });
  }

  if (!['student', 'teacher', 'admin'].includes(role)) {
    return res.status(400).json({ message: '无效的角色' });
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

  const user = {
    id: result.lastInsertRowid,
    username,
    name,
    role,
    class_name
  };

  res.status(201).json({ message: '注册成功', user });
});

module.exports = router;
