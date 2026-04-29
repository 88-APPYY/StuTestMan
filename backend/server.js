const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { initDatabase, getDb } = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

app.use((req, res, next) => {
  req.db = getDb();
  next();
});

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const classRoutes = require('./routes/classes');
const topicRoutes = require('./routes/topics');
const selectionRoutes = require('./routes/selections');
const progressRoutes = require('./routes/progresses');
const scoreRoutes = require('./routes/scores');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/selections', selectionRoutes);
app.use('/api/progresses', progressRoutes);
app.use('/api/scores', scoreRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '服务运行正常' });
});

const startServer = async () => {
  await initDatabase();
  
  const db = getDb();
  const bcrypt = require('bcryptjs');
  
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const salt = bcrypt.genSaltSync(10);
    const adminPassword = bcrypt.hashSync('admin123', salt);
    const teacherPassword = bcrypt.hashSync('teacher123', salt);
    const studentPassword = bcrypt.hashSync('student123', salt);
    
    db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)')
      .run('admin', adminPassword, '系统管理员', 'admin');
    
    db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)')
      .run('teacher1', teacherPassword, '张教授', 'teacher');
    
    db.prepare('INSERT INTO users (username, password, name, role, class_name) VALUES (?, ?, ?, ?, ?)')
      .run('student1', studentPassword, '李同学', 'student', '计算机1班');
    
    db.prepare('INSERT INTO classes (class_name) VALUES (?)').run('计算机1班');
    db.forceSave();
    
    console.log('默认账户已创建:');
    console.log('  管理员: admin / admin123');
    console.log('  教师: teacher1 / teacher123');
    console.log('  学生: student1 / student123');
  }
  
  app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
  });
};

startServer();
