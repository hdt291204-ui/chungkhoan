import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { apiFetch } from "./api"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b", sell: "#ff4560",
  blue: "#3b82f6",
}

function Input({ label, value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 12, color: C.muted, marginBottom: 6 }}>{label}</label>
      <input
        type="password" value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} required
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

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get("token") || ""
  const navigate = useNavigate()

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setError("")
    if (password.length < 6) return setError("Mật khẩu phải ít nhất 6 ký tự")
    if (password !== confirm) return setError("Mật khẩu xác nhận không khớp")

    setLoading(true)
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      })
      setDone(true)
      setTimeout(() => navigate("/login"), 2000)
    } catch (err) {
      setError(err.message || "Đã có lỗi xảy ra")
    } finally {
      setLoading(false)
    }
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
          }}>🔐</div>
          <div style={{ fontWeight: 800, fontSize: 22, color: C.text }}>Đặt lại mật khẩu</div>
        </div>

        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28 }}>
          {!token ? (
            <div style={{ textAlign: "center", color: C.sell, fontSize: 13 }}>
              Liên kết không hợp lệ. Vui lòng yêu cầu lại từ trang{" "}
              <Link to="/forgot-password" style={{ color: C.accent }}>quên mật khẩu</Link>.
            </div>
          ) : done ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>✅</div>
              <div style={{ color: C.text, fontWeight: 600, marginBottom: 8 }}>Đặt lại mật khẩu thành công!</div>
              <div style={{ color: C.muted, fontSize: 13 }}>Đang chuyển đến trang đăng nhập...</div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <Input label="Mật khẩu mới" value={password} onChange={setPassword} placeholder="Ít nhất 6 ký tự" />
              <Input label="Xác nhận mật khẩu mới" value={confirm} onChange={setConfirm} placeholder="Nhập lại mật khẩu mới" />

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
                {loading ? "Đang xử lý..." : "Đặt lại mật khẩu"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
