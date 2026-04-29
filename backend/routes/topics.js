const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const { teacher_id, status } = req.query;
  let query = `
    SELECT t.*, u.name as teacher_name 
    FROM topics t 
    LEFT JOIN users u ON t.teacher_id = u.id 
    WHERE 1=1
  `;
  const params = [];

  if (teacher_id) {
    query += ' AND t.teacher_id = ?';
    params.push(teacher_id);
  }
  if (status) {
    query += ' AND t.status = ?';
    params.push(status);
  }

  query += ' ORDER BY t.created_at DESC';

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const row = db.prepare(`
    SELECT t.*, u.name as teacher_name 
    FROM topics t 
    LEFT JOIN users u ON t.teacher_id = u.id 
    WHERE t.id = ?
  `).get(id);
  
  if (!row) {
    return res.status(404).json({ message: '课题不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { title, description, teacher_id, max_students } = req.body;
  
  if (!title || !teacher_id) {
    return res.status(400).json({ message: '课题标题和教师ID不能为空' });
  }

  const result = db.prepare(
    'INSERT INTO topics (title, description, teacher_id, max_students) VALUES (?, ?, ?, ?)'
  ).run(title, description || '', teacher_id, max_students || 1);

  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '课题创建成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { title, description, max_students, status } = req.body;
  
  if (!title) {
    return res.status(400).json({ message: '课题标题不能为空' });
  }

  const result = db.prepare(
    'UPDATE topics SET title = ?, description = ?, max_students = ?, status = ? WHERE id = ?'
  ).run(title, description || '', max_students || 1, status || 'available', id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '课题不存在' });
  }
  
  db.save();
  res.json({ message: '课题更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM topics WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '课题不存在' });
  }
  
  db.save();
  res.json({ message: '课题删除成功' });
});

module.exports = router;
