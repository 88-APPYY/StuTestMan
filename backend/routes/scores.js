const express = require('express');
const router = express.Router();

const calculateTotal = (proposal_score, midterm_score, final_score) => {
  let total = 0;
  let count = 0;
  if (proposal_score !== null && proposal_score !== undefined) {
    total += proposal_score;
    count++;
  }
  if (midterm_score !== null && midterm_score !== undefined) {
    total += midterm_score;
    count++;
  }
  if (final_score !== null && final_score !== undefined) {
    total += final_score;
    count++;
  }
  return count > 0 ? total / count : null;
};

router.get('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id } = req.query;
  let query = `
    SELECT s.*, 
           u.name as student_name, u.class_name,
           t.title as topic_title
    FROM scores s 
    LEFT JOIN users u ON s.student_id = u.id 
    LEFT JOIN topics t ON s.topic_id = t.id 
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
           t.title as topic_title
    FROM scores s 
    LEFT JOIN users u ON s.student_id = u.id 
    LEFT JOIN topics t ON s.topic_id = t.id 
    WHERE s.id = ?
  `).get(id);
  
  if (!row) {
    return res.status(404).json({ message: '评分记录不存在' });
  }
  res.json(row);
});

router.post('/', (req, res) => {
  const db = req.db;
  const { student_id, topic_id, proposal_score, midterm_score, final_score } = req.body;
  
  if (!student_id || !topic_id) {
    return res.status(400).json({ message: '学生ID和课题ID不能为空' });
  }

  const total_score = calculateTotal(proposal_score, midterm_score, final_score);

  const result = db.prepare(
    `INSERT INTO scores (student_id, topic_id, proposal_score, midterm_score, final_score, total_score) 
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    student_id, 
    topic_id, 
    proposal_score !== undefined ? proposal_score : null, 
    midterm_score !== undefined ? midterm_score : null, 
    final_score !== undefined ? final_score : null, 
    total_score
  );

  db.save();
  res.status(201).json({ id: result.lastInsertRowid, message: '评分创建成功' });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  const { proposal_score, midterm_score, final_score } = req.body;
  
  let updates = [];
  let params = [];

  if (proposal_score !== undefined) {
    updates.push('proposal_score = ?');
    params.push(proposal_score);
  }
  if (midterm_score !== undefined) {
    updates.push('midterm_score = ?');
    params.push(midterm_score);
  }
  if (final_score !== undefined) {
    updates.push('final_score = ?');
    params.push(final_score);
  }

  if (updates.length === 0) {
    return res.status(400).json({ message: '没有需要更新的字段' });
  }

  updates.push("updated_at = datetime('now')");
  
  const currentScore = db.prepare('SELECT proposal_score, midterm_score, final_score FROM scores WHERE id = ?').get(id);
  
  if (!currentScore) {
    return res.status(404).json({ message: '评分记录不存在' });
  }

  const newProposal = proposal_score !== undefined ? proposal_score : currentScore.proposal_score;
  const newMidterm = midterm_score !== undefined ? midterm_score : currentScore.midterm_score;
  const newFinal = final_score !== undefined ? final_score : currentScore.final_score;
  
  const total_score = calculateTotal(newProposal, newMidterm, newFinal);
  updates.push('total_score = ?');
  params.push(total_score);

  const query = 'UPDATE scores SET ' + updates.join(', ') + ' WHERE id = ?';
  params.push(id);

  db.prepare(query).run(...params);
  
  db.save();
  res.json({ message: '评分更新成功' });
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  const { id } = req.params;
  
  const result = db.prepare('DELETE FROM scores WHERE id = ?').run(id);
  
  if (result.changes === 0) {
    return res.status(404).json({ message: '评分记录不存在' });
  }
  
  db.save();
  res.json({ message: '评分删除成功' });
});

module.exports = router;
