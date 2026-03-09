/**
 * SQLite 数据库初始化及建表
 * 使用 better-sqlite3 同步 API
 */
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import config from '../config';

// 确保 data 目录存在
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.resolve(process.cwd(), config.db.path);
const db = new Database(dbPath);

// 启用外键约束
db.pragma('foreign_keys = ON');

/**
 * 创建所有表
 */
function createTables() {
  // 用户表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid VARCHAR(64) UNIQUE NOT NULL,
      nickname VARCHAR(32) DEFAULT '',
      avatar_url VARCHAR(512) DEFAULT '',
      invite_code VARCHAR(16) UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 关系表（情侣/搭档绑定）
  db.exec(`
    CREATE TABLE IF NOT EXISTS relationships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id_1 INTEGER NOT NULL,
      user_id_2 INTEGER NOT NULL,
      bind_date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id_1) REFERENCES users(id),
      FOREIGN KEY (user_id_2) REFERENCES users(id)
    );
  `);

  // 分类表
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(16) NOT NULL,
      icon VARCHAR(256) DEFAULT '',
      sort INTEGER DEFAULT 0,
      created_by INTEGER NOT NULL,
      relationship_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (relationship_id) REFERENCES relationships(id)
    );
  `);

  // 菜品表
  db.exec(`
    CREATE TABLE IF NOT EXISTS dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(32) NOT NULL,
      category_id INTEGER NOT NULL,
      image_url VARCHAR(512) DEFAULT '',
      tag VARCHAR(64) DEFAULT '',
      order_count INTEGER DEFAULT 0,
      created_by INTEGER NOT NULL,
      relationship_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (relationship_id) REFERENCES relationships(id)
    );
  `);

  // 点菜订单表
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      relationship_id INTEGER NOT NULL,
      meal_type VARCHAR(16) DEFAULT 'other',
      comment VARCHAR(256) DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (relationship_id) REFERENCES relationships(id)
    );
  `);

  // 订单-菜品关联表
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      dish_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (dish_id) REFERENCES dishes(id)
    );
  `);
}

createTables();

export default db as import('better-sqlite3').Database;
