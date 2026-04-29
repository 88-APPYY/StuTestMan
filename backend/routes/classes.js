const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const rows = db.prepare('SELECT * FROM classes ORDER BY created_at DESC').all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const row = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
  
  if (!row) {
    return res.status(404).json({ message: '班级不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { class_name } = req.body;
  
  if (!class_name) {
    return res.status(400).json({ message: '班级名称不能为空' });
  }

  const existingClass = db.prepare('SELECT id FROM classes WHERE class_name = ?').get(class_name);
  
  if (existingClass) {
    return res.status(400).json({ message: '班级名称已存在' });
  }

  const result = db.prepare('INSERT INTO classes (class_name) VALUES (?)').run(class_name);
  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '班级创建成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { class_name } = req.body;
  
  if (!class_name) {
    return res.status(400).json({ message: '班级名称不能为空' });
  }

  const existingClass = db.prepare('SELECT id FROM classes WHERE class_name = ? AND id != ?').get(class_name, id);
  
  if (existingClass) {
    return res.status(400).json({ message: '班级名称已存在' });
  }

  const result = db.prepare('UPDATE classes SET class_name = ? WHERE id = ?').run(class_name, id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '班级不存在' });
  }
  
  db.save();
  res.json({ message: '班级更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM classes WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '班级不存在' });
  }
  
  db.save();
  res.json({ message: '班级删除成功' });
});

module.exports = router;
