import fs from 'fs';
import path from 'path';
import initSqlJs, { Database, SqlValue } from 'sql.js';

const DB_DIR = path.join(process.cwd(), 'database');
const DB_PATH = path.join(DB_DIR, 'student360.db');
const SCHEMA_PATH = path.join(process.cwd(), 'server', 'db', 'schema.sql');

// Ensure storage directories exist
const UPLOAD_DIRS = [
  DB_DIR,
  path.join(process.cwd(), 'backups'),
  path.join(process.cwd(), 'uploads'),
  path.join(process.cwd(), 'uploads', 'students'),
  path.join(process.cwd(), 'uploads', 'parents'),
  path.join(process.cwd(), 'uploads', 'worksheets'),
  path.join(process.cwd(), 'uploads', 'syllabus'),
  path.join(process.cwd(), 'uploads', 'imports'),
];

UPLOAD_DIRS.forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

let dbInstance: Database | null = null;
let SQL: any = null;

export async function initDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  // Execute Schema migrations
  if (fs.existsSync(SCHEMA_PATH)) {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    dbInstance.exec(schemaSql);
  }

  // Enable foreign keys
  dbInstance.exec('PRAGMA foreign_keys = ON;');

  // Save initial database state
  saveDatabase();

  return dbInstance;
}

export function getDb(): Database {
  if (!dbInstance) {
    throw new Error('Database is not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

export function saveDatabase(): void {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('Error saving database to disk:', err);
  }
}

/**
 * Execute a query that returns multiple rows
 */
export function query<T = any>(sql: string, params: SqlValue[] = []): T[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  const rows: T[] = [];
  try {
    stmt.bind(params);
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as unknown as T);
    }
  } finally {
    stmt.free();
  }
  return rows;
}

/**
 * Execute a query that returns a single row
 */
export function queryOne<T = any>(sql: string, params: SqlValue[] = []): T | null {
  const rows = query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Execute an INSERT / UPDATE / DELETE statement and auto-save
 */
export function run(sql: string, params: SqlValue[] = []): { changes: number } {
  const db = getDb();
  db.run(sql, params);
  saveDatabase();
  return { changes: db.getRowsModified() };
}

/**
 * Execute raw SQL script
 */
export function exec(sql: string): void {
  const db = getDb();
  db.exec(sql);
  saveDatabase();
}

/**
 * Transaction helper
 */
export function transaction<T>(callback: () => T): T {
  const db = getDb();
  db.exec('BEGIN TRANSACTION;');
  try {
    const result = callback();
    db.exec('COMMIT;');
    saveDatabase();
    return result;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

/**
 * Reload database from a binary buffer (used during restore)
 */
export async function reloadFromBuffer(buffer: Buffer): Promise<void> {
  if (!SQL) {
    SQL = await initSqlJs();
  }
  dbInstance = new SQL.Database(buffer);
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  saveDatabase();
}

/**
 * Export DB buffer
 */
export function exportDbBuffer(): Buffer {
  const db = getDb();
  const data = db.export();
  return Buffer.from(data);
}
