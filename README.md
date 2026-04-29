# 学生毕设管理系统

前后端分离的学生毕业设计管理系统，支持管理员、教师、学生三种角色，覆盖课题发布、选题申请、进度跟踪、成绩管理全流程。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 (CDN)、Axios、原生 CSS |
| 后端 | Node.js、Express |
| 数据库 | SQLite（sql.js，本地文件存储） |
| 认证 | bcryptjs 密码加密，Session 存储用户状态 |

---

## 项目结构

```
├── backend/
│   ├── routes/
│   │   ├── auth.js          # 登录/注册
│   │   ├── users.js         # 用户管理
│   │   ├── classes.js       # 班级管理
│   │   ├── topics.js        # 课题管理
│   │   ├── selections.js    # 选题管理
│   │   ├── progresses.js    # 进度管理
│   │   └── scores.js        # 成绩管理
│   ├── database.js          # 数据库初始化与封装
│   ├── server.js            # 入口文件
│   └── package.json
└── frontend/
    └── index.html           # 单页应用（Vue 3 SPA）
```

---

## 数据库设计

数据库文件自动生成于 `backend/database.db`（SQLite）。

### 表结构

**users** — 用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| username | TEXT UNIQUE | 用户名 |
| password | TEXT | bcrypt 加密密码 |
| name | TEXT | 真实姓名 |
| role | TEXT | 角色：admin / teacher / student |
| class_name | TEXT | 班级（学生专用） |

**classes** — 班级表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| class_name | TEXT UNIQUE | 班级名称 |

**topics** — 课题表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| title | TEXT | 课题名称 |
| description | TEXT | 课题描述 |
| teacher_id | INTEGER FK | 指导教师 |
| status | TEXT | available / selected / completed |
| max_students | INTEGER | 最大可选人数 |

**selections** — 选题表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| student_id | INTEGER FK | 学生 |
| topic_id | INTEGER FK | 课题 |
| status | TEXT | pending / approved / rejected |

**progresses** — 进度表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| student_id | INTEGER FK | 学生 |
| topic_id | INTEGER FK | 课题 |
| stage | TEXT | 阶段：proposal / midterm / final |
| content | TEXT | 进度内容 |
| status | TEXT | pending / approved / rejected |
| feedback | TEXT | 教师反馈 |

**scores** — 成绩表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| student_id | INTEGER FK | 学生 |
| topic_id | INTEGER FK | 课题 |
| proposal_score | REAL | 开题成绩 |
| midterm_score | REAL | 中期成绩 |
| final_score | REAL | 终期成绩 |
| total_score | REAL | 综合成绩 |

---

## 快速启动

### 环境要求

- Node.js >= 16

### 安装依赖

```bash
cd backend
npm install
```

### 启动后端

```bash
npm start
```

服务默认运行在 `http://localhost:3000`，首次启动自动初始化数据库并创建默认账户。

### 访问前端

直接用浏览器打开 `frontend/index.html` 即可（无需构建）。

---

## 默认账户

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 教师 | teacher1 | teacher123 |
| 学生 | student1 | student123 |

---

## API 接口

所有接口前缀为 `/api`，返回 JSON 格式。

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 登录 |
| POST | /api/auth/register | 注册 |
| GET/POST/PUT/DELETE | /api/users | 用户管理 |
| GET/POST/PUT/DELETE | /api/classes | 班级管理 |
| GET/POST/PUT/DELETE | /api/topics | 课题管理 |
| GET/POST/PUT/DELETE | /api/selections | 选题管理 |
| GET/POST/PUT/DELETE | /api/progresses | 进度管理 |
| GET/POST/PUT/DELETE | /api/scores | 成绩管理 |
| GET | /api/health | 健康检查 |

---

## 角色权限

| 功能 | 管理员 | 教师 | 学生 |
|------|--------|------|------|
| 用户管理 | ✅ | ❌ | ❌ |
| 班级管理 | ✅ | ❌ | ❌ |
| 课题管理 | ✅ | ✅（仅自己） | 浏览 |
| 选题审核 | ✅ | ✅ | 申请 |
| 进度审核 | ❌ | ✅ | 提交 |
| 成绩管理 | ❌ | ✅ | 查看 |
