const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id, stage, status } = req.query;
  let query = `
    SELECT p.*, 
           u.name as student_name, u.class_name,
           t.title as topic_title
    FROM progresses p 
    LEFT JOIN users u ON p.student_id = u.id 
    LEFT JOIN topics t ON p.topic_id = t.id 
    WHERE 1=1
  `;
  const params = [];

  if (student_id) {
    query += ' AND p.student_id = ?';
    params.push(student_id);
  }
  if (topic_id) {
    query += ' AND p.topic_id = ?';
    params.push(topic_id);
  }
  if (stage) {
    query += ' AND p.stage = ?';
    params.push(stage);
  }
  if (status) {
    query += ' AND p.status = ?';
    params.push(status);
  }

  query += ' ORDER BY p.created_at DESC';

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const row = db.prepare(`
    SELECT p.*, 
           u.name as student_name, u.class_name,
           t.title as topic_title
    FROM progresses p 
    LEFT JOIN users u ON p.student_id = u.id 
    LEFT JOIN topics t ON p.topic_id = t.id 
    WHERE p.id = ?
  `).get(id);
  
  if (!row) {
    return res.status(404).json({ message: '进度记录不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id, stage, content } = req.body;
  
  if (!student_id || !topic_id || !stage) {
    return res.status(400).json({ message: '学生ID、课题ID和阶段不能为空' });
  }

  const result = db.prepare(
    'INSERT INTO progresses (student_id, topic_id, stage, content, status) VALUES (?, ?, ?, ?, ?)'
  ).run(student_id, topic_id, stage, content || '', 'pending');

  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '进度提交成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { content, status, feedback } = req.body;
  
  let updates = [];
  let params = [];

  if (content !== undefined) {
    updates.push('content = ?');
    params.push(content);
  }
  if (status) {
    updates.push('status = ?');
    params.push(status);
  }
  if (feedback !== undefined) {
    updates.push('feedback = ?');
    params.push(feedback);
  }

  if (updates.length === 0) {
    return res.status(400).json({ message: '没有需要更新的字段' });
  }

  updates.push("updated_at = datetime('now')");
  const query = 'UPDATE progresses SET ' + updates.join(', ') + ' WHERE id = ?';
  params.push(id);

  const result = db.prepare(query).run(...params);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '进度记录不存在' });
  }
  
  db.save();
  res.json({ message: '进度更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM progresses WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '进度记录不存在' });
  }
  
  db.save();
  res.json({ message: '进度删除成功' });
});

module.exports = router;
