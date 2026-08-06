import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { useAuth } from "./AuthContext"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b", sell: "#ff4560",
  blue: "#3b82f6",
}

function Input({ label, type, value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 12, color: C.muted, marginBottom: 6 }}>{label}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", boxSizing: "border-box",
          background: C.bg, border: `1px solid ${C.border}`,
          borderRadius: 8, padding: "10px 14px", color: C.text, fontSize: 14, outline: "none",
        }}
        onFocus={e => e.target.style.borderColor = C.accent}
        onBlur={e => e.target.style.borderColor = C.border}
      />
    </div>
  )
}

export default function LoginPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState("login")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (mode === "login") {
        await login(email, password)
      } else {
        if (!username) { setError("Vui lòng nhập tên người dùng"); return }
        if (password.length < 6) { setError("Mật khẩu phải ít nhất 6 ký tự"); return }
        await register(username, email, password)
      }
      navigate("/")
    } catch (err) {
      const msg = err.message || ""
      if (msg.includes("Invalid login")) setError("Email hoặc mật khẩu không đúng")
      else if (msg.includes("already registered")) setError("Email đã được sử dụng")
      else if (msg.includes("Password")) setError("Mật khẩu phải ít nhất 6 ký tự")
      else setError(msg || "Đã có lỗi xảy ra")
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setMode(m => m === "login" ? "register" : "login")
    setError(""); setUsername(""); setEmail(""); setPassword("")
  }

  return (
    <div style={{
      background: C.bg, minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center",
      fontFamily: "'Inter','Segoe UI',sans-serif",
    }}>
      <div style={{ width: "100%", maxWidth: 400, padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            background: `linear-gradient(135deg,${C.accent},${C.blue})`,
            width: 56, height: 56, borderRadius: 16, margin: "0 auto 14px",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28,
          }}>📈</div>
          <div style={{ fontWeight: 800, fontSize: 22, color: C.text }}>TrendIQ</div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Phân tích xu hướng cổ phiếu</div>
        </div>

        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28 }}>
          <div style={{ fontWeight: 700, fontSize: 17, color: C.text, marginBottom: 22 }}>
            {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </div>

          <form onSubmit={submit}>
            {mode === "register" && (
              <Input label="Tên người dùng" type="text" value={username} onChange={setUsername} placeholder="nguyenvana" />
            )}
            <Input label="Email" type="email" value={email} onChange={setEmail} placeholder="example@email.com" />
            <Input label="Mật khẩu" type="password" value={password} onChange={setPassword} placeholder="Ít nhất 6 ký tự" />

            {mode === "login" && (
              <div style={{ textAlign: "right", marginTop: -8, marginBottom: 16 }}>
                <Link to="/forgot-password" style={{ color: C.muted, fontSize: 12, textDecoration: "none" }}>
                  Quên mật khẩu?
                </Link>
              </div>
            )}

            {error && (
              <div style={{
                background: "#ff456018", border: `1px solid #ff456033`,
                borderRadius: 8, padding: "10px 14px", color: C.sell, fontSize: 13, marginBottom: 16,
              }}>{error}</div>
            )}

            <button type="submit" disabled={loading} style={{
              width: "100%",
              background: loading ? C.card : `linear-gradient(135deg,${C.accent},${C.blue})`,
              color: loading ? C.muted : "#000",
              border: "none", borderRadius: 10, padding: "12px",
              fontWeight: 800, fontSize: 15, cursor: loading ? "not-allowed" : "pointer",
            }}>
              {loading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: "center", fontSize: 13, color: C.muted }}>
            {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
            <span onClick={switchMode} style={{ color: C.accent, cursor: "pointer", fontWeight: 600 }}>
              {mode === "login" ? "Đăng ký ngay" : "Đăng nhập"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
