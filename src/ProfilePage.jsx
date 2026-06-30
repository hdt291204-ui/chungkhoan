import { useAuth } from "./AuthContext"
import Navbar from "./Navbar"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b",
  blue: "#3b82f6", purple: "#a855f7",
}

export default function ProfilePage() {
  const { user } = useAuth()

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter','Segoe UI',sans-serif" }}>
      <Navbar />

      <div style={{ maxWidth: 520, margin: "0 auto", padding: "40px 16px" }}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 800 }}>👤 Hồ sơ cá nhân</h2>

        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
          {/* Avatar section */}
          <div style={{
            background: `linear-gradient(135deg,${C.accent}33,${C.blue}33)`,
            padding: "32px", display: "flex", alignItems: "center", gap: 20,
            borderBottom: `1px solid ${C.border}`,
          }}>
            <div style={{
              width: 72, height: 72, borderRadius: "50%",
              background: `linear-gradient(135deg,${C.accent},${C.blue})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 30, fontWeight: 800, color: "#000",
            }}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{user?.username}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{user?.email}</div>
              {user?.is_admin && (
                <div style={{
                  marginTop: 8, display: "inline-block",
                  background: C.purple + "22", border: `1px solid ${C.purple}44`,
                  color: C.purple, borderRadius: 20, padding: "3px 12px",
                  fontSize: 11, fontWeight: 700,
                }}>🛡️ ADMIN</div>
              )}
            </div>
          </div>

          {/* Info rows */}
          {[
            { label: "Tên người dùng", value: user?.username, icon: "👤" },
            { label: "Email", value: user?.email, icon: "✉️" },
            { label: "ID tài khoản", value: `#${user?.id}`, icon: "🔑" },
            { label: "Vai trò", value: user?.is_admin ? "Quản trị viên" : "Người dùng", icon: "🏷️" },
          ].map(row => (
            <div key={row.label} style={{
              display: "flex", alignItems: "center", gap: 16,
              padding: "16px 24px", borderBottom: `1px solid ${C.border}`,
            }}>
              <div style={{ fontSize: 20, width: 28, textAlign: "center" }}>{row.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 2 }}>{row.label}</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{row.value}</div>
              </div>
            </div>
          ))}

          <div style={{ padding: "16px 24px", fontSize: 12, color: C.muted }}>
            Token đăng nhập có hiệu lực trong 7 ngày kể từ lần đăng nhập gần nhất.
          </div>
        </div>
      </div>
    </div>
  )
}
