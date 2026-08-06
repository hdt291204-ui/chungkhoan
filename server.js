import express from 'express'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import nodemailer from 'nodemailer'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
try { process.loadEnvFile(join(__dirname, '.env')) } catch {}

const app = express()
app.use(express.json())
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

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
db.exec(`
  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    path TEXT,
    user_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)

// Serve the built React app from dist in production mode
app.use(express.static(join(__dirname, 'dist')))
try { db.exec('ALTER TABLE users ADD COLUMN reset_token TEXT') } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN reset_token_expires INTEGER') } catch {}

app.get(/.*/, (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Không tìm thấy API' })
  }
  res.sendFile(join(__dirname, 'dist', 'index.html'))
})

const JWT_SECRET = process.env.JWT_SECRET || 'trendiq-local-secret-2024'
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'
const GMAIL_USER = process.env.GMAIL_USER
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD

const mailer = (GMAIL_USER && GMAIL_APP_PASSWORD)
  ? nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })
  : null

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
    const user = { id: result.lastInsertRowid, username: username.trim(), email: email.trim().toLowerCase(), is_admin: result.lastInsertRowid === 1 }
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

  const user = { id: row.id, username: row.username, email: row.email, is_admin: row.id === 1 }
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' })
  res.json({ token, user })
})

app.get('/api/auth/me', auth, (req, res) => {
  const { iat, exp, ...user } = req.user
  res.json({ user })
})

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body || {}
  if (!email) return res.status(400).json({ error: 'Vui lòng nhập email' })
  if (!mailer) return res.status(500).json({ error: 'Máy chủ chưa cấu hình gửi email' })

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase())
  if (row) {
    const token = crypto.randomBytes(32).toString('hex')
    const expires = Date.now() + 60 * 60 * 1000
    db.prepare('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?').run(token, expires, row.id)

    const resetLink = `${FRONTEND_URL}/reset-password?token=${token}`
    try {
      await mailer.sendMail({
        from: `"TrendIQ" <${GMAIL_USER}>`,
        to: row.email,
        subject: 'Đặt lại mật khẩu TrendIQ',
        html: `
          <p>Xin chào ${row.username},</p>
          <p>Nhấn vào liên kết dưới đây để đặt lại mật khẩu. Liên kết có hiệu lực trong 1 giờ:</p>
          <p><a href="${resetLink}">${resetLink}</a></p>
          <p>Nếu bạn không yêu cầu điều này, hãy bỏ qua email này.</p>
        `,
      })
    } catch (err) {
      console.error('Send mail error:', err.message)
      return res.status(500).json({ error: 'Không gửi được email, vui lòng thử lại sau' })
    }
  }

  res.json({ ok: true, message: 'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi' })
})

app.post('/api/auth/reset-password', async (req, res) => {
  const { token, password } = req.body || {}
  if (!token || !password) return res.status(400).json({ error: 'Thiếu thông tin' })
  if (password.length < 6) return res.status(400).json({ error: 'Mật khẩu phải ít nhất 6 ký tự' })

  const row = db.prepare('SELECT * FROM users WHERE reset_token = ?').get(token)
  if (!row || !row.reset_token_expires || Date.now() > row.reset_token_expires)
    return res.status(400).json({ error: 'Liên kết không hợp lệ hoặc đã hết hạn' })

  const hash = await bcrypt.hash(password, 10)
  db.prepare('UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?').run(hash, row.id)
  res.json({ ok: true })
})

app.post('/api/visit', (req, res) => {
  const { path } = req.body || {}
  let userId = null
  const token = req.headers.authorization?.split(' ')[1]
  if (token) {
    try { userId = jwt.verify(token, JWT_SECRET).id } catch {}
  }
  db.prepare('INSERT INTO visits (path, user_id) VALUES (?, ?)').run(path || '/', userId)
  res.json({ ok: true })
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

app.get('/api/admin/visits', auth, adminOnly, (req, res) => {
  const total = db.prepare('SELECT COUNT(*) c FROM visits').get().c
  const uniqueVisitors = db.prepare('SELECT COUNT(DISTINCT user_id) c FROM visits WHERE user_id IS NOT NULL').get().c
  const today = new Date().toISOString().slice(0, 10)
  const todayCount = db.prepare("SELECT COUNT(*) c FROM visits WHERE created_at LIKE ?").get(`${today}%`).c
  const byDay = db.prepare(`
    SELECT substr(created_at, 1, 10) day, COUNT(*) count
    FROM visits GROUP BY day ORDER BY day DESC LIMIT 14
  `).all()
  res.json({ total, uniqueVisitors, todayCount, byDay })
})

app.delete('/api/admin/users/:id', auth, adminOnly, (req, res) => {
  const id = parseInt(req.params.id)
  if (id === 1) return res.status(400).json({ error: 'Không thể xóa tài khoản admin' })
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  res.json({ ok: true })
})

app.listen(3001, () => console.log('Auth server: http://localhost:3001'))
