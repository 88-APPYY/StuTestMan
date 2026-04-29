const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
const dbPath = path.join(__dirname, 'database.db');

let saveTimeout = null;
const SAVE_DEBOUNCE_MS = 500;
let pendingSave = false;

const DatabaseWrapper = function(sqlDb) {
  this.db = sqlDb;
  
  this.prepare = function(sql) {
    const self = this;
    return {
      run: function(...params) {
        try {
          const stmt = self.db.prepare(sql);
          if (params.length > 0) {
            stmt.bind(params);
          }
          const result = stmt.step();
          const lastInsertRowid = self.db.exec('SELECT last_insert_rowid() as id')[0]?.values[0][0] || 0;
          const changes = self.db.getRowsModified();
          stmt.free();
          
          if (changes > 0) {
            self.scheduleSave();
          }
          
          return { lastInsertRowid, changes };
        } catch (e) {
          console.error('SQL Error:', e.message);
          console.error('SQL:', sql);
          console.error('Params:', params);
          throw e;
        }
      },
      get: function(...params) {
        try {
          const stmt = self.db.prepare(sql);
          if (params.length > 0) {
            stmt.bind(params);
          }
          if (stmt.step()) {
            const row = stmt.getAsObject();
            stmt.free();
            return row;
          }
          stmt.free();
          return undefined;
        } catch (e) {
          console.error('SQL Error:', e.message);
          console.error('SQL:', sql);
          console.error('Params:', params);
          throw e;
        }
      },
      all: function(...params) {
        try {
          const stmt = self.db.prepare(sql);
          const rows = [];
          
          if (params.length > 0) {
            stmt.bind(params);
          }
          
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          
          stmt.free();
          return rows;
        } catch (e) {
          console.error('SQL Error:', e.message);
          console.error('SQL:', sql);
          console.error('Params:', params);
          throw e;
        }
      }
    };
  };
  
  this.exec = function(sql) {
    this.db.run(sql);
    this.scheduleSave();
  };
  
  this.scheduleSave = function() {
    pendingSave = true;
    
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }
    
    saveTimeout = setTimeout(() => {
      this.save();
    }, SAVE_DEBOUNCE_MS);
  };
  
  this.save = function() {
    if (!pendingSave && saveTimeout === null) {
      return;
    }
    
    if (saveTimeout) {
      clearTimeout(saveTimeout);
      saveTimeout = null;
    }
    
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(dbPath, buffer);
      pendingSave = false;
    } catch (e) {
      console.error('保存数据库失败:', e.message);
      throw e;
    }
  };
  
  this.forceSave = function() {
    this.save();
  };
};

const createIndexes = (sqlDb) => {
  console.log('创建数据库索引...');
  
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
    'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)',
    'CREATE INDEX IF NOT EXISTS idx_users_class_name ON users(class_name)',
    
    'CREATE INDEX IF NOT EXISTS idx_topics_teacher_id ON topics(teacher_id)',
    'CREATE INDEX IF NOT EXISTS idx_topics_status ON topics(status)',
    
    'CREATE INDEX IF NOT EXISTS idx_selections_student_id ON selections(student_id)',
    'CREATE INDEX IF NOT EXISTS idx_selections_topic_id ON selections(topic_id)',
    'CREATE INDEX IF NOT EXISTS idx_selections_status ON selections(status)',
    
    'CREATE INDEX IF NOT EXISTS idx_progresses_student_id ON progresses(student_id)',
    'CREATE INDEX IF NOT EXISTS idx_progresses_topic_id ON progresses(topic_id)',
    'CREATE INDEX IF NOT EXISTS idx_progresses_status ON progresses(status)',
    'CREATE INDEX IF NOT EXISTS idx_progresses_stage ON progresses(stage)',
    
    'CREATE INDEX IF NOT EXISTS idx_scores_student_id ON scores(student_id)',
    'CREATE INDEX IF NOT EXISTS idx_scores_topic_id ON scores(topic_id)'
  ];
  
  indexes.forEach(index => {
    try {
      sqlDb.run(index);
    } catch (e) {
      console.warn('创建索引失败:', index, e.message);
    }
  });
  
  console.log('数据库索引创建完成');
};

const initDatabase = async () => {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    const sqlDb = new SQL.Database(fileBuffer);
    createIndexes(sqlDb);
    db = new DatabaseWrapper(sqlDb);
  } else {
    const sqlDb = new SQL.Database();
    db = new DatabaseWrapper(sqlDb);
    
    sqlDb.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        class_name TEXT,
        teacher_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS selections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        topic_id INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    createIndexes(sqlDb);
    db.forceSave();
  }
  
  console.log('成功连接到SQLite数据库');
  
  process.on('SIGINT', () => {
    console.log('\n正在保存数据库...');
    if (db) {
      db.forceSave();
    }
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('\n正在保存数据库...');
    if (db) {
      db.forceSave();
    }
    process.exit(0);
  });
};

module.exports = {
  initDatabase,
  getDb: () => db
};
