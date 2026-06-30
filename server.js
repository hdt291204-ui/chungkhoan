import express from 'express'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(express.json())

const db = new Database(join(__dirname, 'users.db'))
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)

const JWT_SECRET = process.env.JWT_SECRET || 'trendiq-local-secret-2024'

function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Chưa đăng nhập' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập hết hạn' })
  }
}

app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body || {}
  if (!username || !email || !password)
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' })
  if (password.length < 6)
    return res.status(400).json({ error: 'Mật khẩu phải ít nhất 6 ký tự' })

  try {
    const hash = await bcrypt.hash(password, 10)
    const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(username.trim(), email.trim().toLowerCase(), hash)
    const user = { id: result.lastInsertRowid, username: username.trim(), email: email.trim().toLowerCase() }
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user })
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(400).json({ error: 'Username hoặc email đã được sử dụng' })
    res.status(500).json({ error: 'Lỗi máy chủ' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password)
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' })

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase())
  if (!row || !(await bcrypt.compare(password, row.password)))
    return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' })

  const user = { id: row.id, username: row.username, email: row.email }
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' })
  res.json({ token, user })
})

app.get('/api/auth/me', auth, (req, res) => {
  const { iat, exp, ...user } = req.user
  res.json({ user })
})

// Admin: chỉ user id=1 mới được truy cập
function adminOnly(req, res, next) {
  if (req.user.id !== 1) return res.status(403).json({ error: 'Không có quyền truy cập' })
  next()
}

app.get('/api/admin/users', auth, adminOnly, (req, res) => {
  const users = db.prepare(`
    SELECT id, username, email, created_at FROM users ORDER BY created_at DESC
  `).all()
  const total = users.length
  const today = new Date().toISOString().slice(0, 10)
  const todayCount = users.filter(u => u.created_at.startsWith(today)).length
  res.json({ total, todayCount, users })
})

app.delete('/api/admin/users/:id', auth, adminOnly, (req, res) => {
  const id = parseInt(req.params.id)
  if (id === 1) return res.status(400).json({ error: 'Không thể xóa tài khoản admin' })
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  res.json({ ok: true })
})

app.listen(3001, () => console.log('Auth server: http://localhost:3001'))
