const db = require('./database');
const bcrypt = require('bcryptjs');

const initDatabase = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      class_name TEXT,
      teacher_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      teacher_id INTEGER NOT NULL,
      status TEXT DEFAULT 'available',
      max_students INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS selections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      topic_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE TABLE IF NOT EXISTS progresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      topic_id INTEGER NOT NULL,
      stage TEXT NOT NULL,
      content TEXT,
      status TEXT DEFAULT 'pending',
      feedback TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      topic_id INTEGER NOT NULL,
      proposal_score REAL,
      midterm_score REAL,
      final_score REAL,
      total_score REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );
  `);

  const salt = bcrypt.genSaltSync(10);
  const adminPassword = bcrypt.hashSync('admin123', salt);
  const teacherPassword = bcrypt.hashSync('teacher123', salt);
  const studentPassword = bcrypt.hashSync('student123', salt);

  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)')
      .run('admin', adminPassword, '系统管理员', 'admin');
  }

  const teacher1Exists = db.prepare('SELECT id FROM users WHERE username = ?').get('teacher1');
  if (!teacher1Exists) {
    db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)')
      .run('teacher1', teacherPassword, '张教授', 'teacher');
  }

  const student1Exists = db.prepare('SELECT id FROM users WHERE username = ?').get('student1');
  if (!student1Exists) {
    db.prepare('INSERT INTO users (username, password, name, role, class_name) VALUES (?, ?, ?, ?, ?)')
      .run('student1', studentPassword, '李同学', 'student', '计算机1班');
  }

  const classExists = db.prepare('SELECT id FROM classes WHERE class_name = ?').get('计算机1班');
  if (!classExists) {
    db.prepare('INSERT INTO classes (class_name) VALUES (?)').run('计算机1班');
  }

  console.log('数据库初始化完成');
  console.log('默认账户:');
  console.log('  管理员: admin / admin123');
  console.log('  教师: teacher1 / teacher123');
  console.log('  学生: student1 / student123');
};

initDatabase();
