const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
const dbPath = path.join(__dirname, 'database.db');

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
  };
  
  this.save = function() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  };
};

const initDatabase = async () => {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    const sqlDb = new SQL.Database(fileBuffer);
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
    
    db.save();
  }
  
  console.log('成功连接到SQLite数据库');
};

module.exports = {
  initDatabase,
  getDb: () => db
};
