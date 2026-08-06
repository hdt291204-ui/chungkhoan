import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = (() => { try { return new URL('.', import.meta.url).pathname } catch { return '.' } })()
const dbPath = join(process.cwd(), 'users.db')
const db = new Database(dbPath)

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`)

db.exec(`
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT,
  user_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`)

const password = '123456'
const hash = bcrypt.hashSync(password, 10)

try {
  const stmt = db.prepare('INSERT OR IGNORE INTO users (id, username, email, password) VALUES (?, ?, ?, ?)')
  stmt.run(1, 'hoang', 'hoangthinh291204@gmail.com', hash)
  console.log('Inserted mock user: hoang / 123456')
} catch (e) {
  console.error('Insert failed:', e.message)
}

db.close()
