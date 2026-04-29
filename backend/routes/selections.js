const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id, status } = req.query;
  let query = `
    SELECT s.*, 
           u.name as student_name, u.class_name,
           t.title as topic_title, t.description as topic_description,
           tu.name as teacher_name
    FROM selections s 
    LEFT JOIN users u ON s.student_id = u.id 
    LEFT JOIN topics t ON s.topic_id = t.id 
    LEFT JOIN users tu ON t.teacher_id = tu.id
    WHERE 1=1
  `;
  const params = [];

  if (student_id) {
    query += ' AND s.student_id = ?';
    params.push(student_id);
  }
  if (topic_id) {
    query += ' AND s.topic_id = ?';
    params.push(topic_id);
  }
  if (status) {
    query += ' AND s.status = ?';
    params.push(status);
  }

  query += ' ORDER BY s.created_at DESC';

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const row = db.prepare(`
    SELECT s.*, 
           u.name as student_name, u.class_name,
           t.title as topic_title, t.description as topic_description,
           tu.name as teacher_name
    FROM selections s 
    LEFT JOIN users u ON s.student_id = u.id 
    LEFT JOIN topics t ON s.topic_id = t.id 
    LEFT JOIN users tu ON t.teacher_id = tu.id
    WHERE s.id = ?
  `).get(id);
  
  if (!row) {
    return res.status(404).json({ message: '选题记录不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id } = req.body;
  
  if (!student_id || !topic_id) {
    return res.status(400).json({ message: '学生ID和课题ID不能为空' });
  }

  const existingSelection = db.prepare(
    'SELECT * FROM selections WHERE student_id = ? AND status IN (?, ?)'
  ).get(student_id, 'pending', 'approved');
  
  if (existingSelection) {
    return res.status(400).json({ message: '您已有待审核或已通过的选题' });
  }

  const result = db.prepare(
    'INSERT INTO selections (student_id, topic_id, status) VALUES (?, ?, ?)'
  ).run(student_id, topic_id, 'pending');

  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '选题提交成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { status } = req.body;
  
  if (!status) {
    return res.status(400).json({ message: '状态不能为空' });
  }

  const result = db.prepare('UPDATE selections SET status = ? WHERE id = ?').run(status, id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '选题记录不存在' });
  }
  
  db.save();
  res.json({ message: '选题状态更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM selections WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '选题记录不存在' });
  }
  
  db.save();
  res.json({ message: '选题删除成功' });
});

module.exports = router;
