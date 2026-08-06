import { useState } from "react"
import { Link } from "react-router-dom"
import { apiFetch } from "./api"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b", sell: "#ff4560",
  blue: "#3b82f6",
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      })
      setSent(true)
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
          }}>🔑</div>
          <div style={{ fontWeight: 800, fontSize: 22, color: C.text }}>Quên mật khẩu</div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Nhập email để nhận liên kết đặt lại mật khẩu</div>
        </div>

        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28 }}>
          {sent ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>📩</div>
              <div style={{ color: C.text, fontWeight: 600, marginBottom: 8 }}>Đã gửi email!</div>
              <div style={{ color: C.muted, fontSize: 13, lineHeight: 1.6 }}>
                Nếu email <b>{email}</b> tồn tại trong hệ thống, một liên kết đặt lại mật khẩu đã được gửi tới hộp thư của bạn. Liên kết có hiệu lực trong 1 giờ.
              </div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12, color: C.muted, marginBottom: 6 }}>Email</label>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="example@email.com" required
                  style={{
                    width: "100%", boxSizing: "border-box",
                    background: C.bg, border: `1px solid ${C.border}`,
                    borderRadius: 8, padding: "10px 14px", color: C.text, fontSize: 14, outline: "none",
                  }}
                  onFocus={e => e.target.style.borderColor = C.accent}
                  onBlur={e => e.target.style.borderColor = C.border}
                />
              </div>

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
                {loading ? "Đang gửi..." : "Gửi liên kết đặt lại"}
              </button>
            </form>
          )}

          <div style={{ marginTop: 18, textAlign: "center", fontSize: 13, color: C.muted }}>
            <Link to="/login" style={{ color: C.accent, fontWeight: 600, textDecoration: "none" }}>
              ← Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
