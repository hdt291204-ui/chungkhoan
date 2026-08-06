import { useState, useEffect } from "react"
import { useAuth } from "./AuthContext"
import { apiFetch } from "./api"
import Navbar from "./Navbar"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b", sell: "#ff4560",
  buy: "#00e396", blue: "#3b82f6", purple: "#a855f7",
}

export default function AdminPage() {
  const { user } = useAuth()
  const [profiles, setProfiles] = useState([])
  const [visits, setVisits] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(null)

  const fetchProfiles = async () => {
    setLoading(true)
    const { users } = await apiFetch("/api/admin/users")
    setProfiles((users || []).map(u => ({ ...u, is_admin: u.id === 1 })))
    setLoading(false)
  }

  const fetchVisits = async () => {
    const data = await apiFetch("/api/admin/visits")
    setVisits(data)
  }

  useEffect(() => { fetchProfiles(); fetchVisits() }, [])

  const handleDelete = async (id, username) => {
    if (!confirm(`Xóa tài khoản "${username}"?`)) return
    setDeleting(id)
    await apiFetch(`/api/admin/users/${id}`, { method: "DELETE" })
    setDeleting(null)
    fetchProfiles()
  }

  const today = new Date().toISOString().slice(0, 10)
  const todayCount = profiles.filter(p => p.created_at?.startsWith(today)).length

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter','Segoe UI',sans-serif" }}>
      <Navbar />

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 16px 40px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>🛡️ Admin Dashboard</h2>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Quản lý người dùng TrendIQ</div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", color: C.muted, padding: 60 }}>Đang tải...</div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
              {[
                { label: "Tổng tài khoản", value: profiles.length, icon: "👥", color: C.accent },
                { label: "Đăng ký hôm nay", value: todayCount, icon: "🆕", color: C.buy },
                { label: "Admin", value: profiles.filter(p => p.is_admin).length, icon: "🛡️", color: C.purple },
                { label: "Tổng lượt truy cập", value: visits?.total ?? "...", icon: "📊", color: C.blue },
                { label: "Truy cập hôm nay", value: visits?.todayCount ?? "...", icon: "📈", color: C.buy },
              ].map(s => (
                <div key={s.label} style={{
                  background: C.card, border: `1px solid ${C.border}`,
                  borderRadius: 14, padding: "18px 24px", flex: "1 1 160px",
                }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, fontWeight: 700, fontSize: 14 }}>
                Danh sách người dùng
              </div>
              <div style={{
                display: "grid", gridTemplateColumns: "1fr 1.5fr 1.3fr 80px",
                padding: "10px 20px", borderBottom: `1px solid ${C.border}`,
                fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase",
              }}>
                <div>Username</div><div>Email</div><div>Đăng ký</div><div></div>
              </div>

              {profiles.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: C.muted }}>Chưa có người dùng</div>
              ) : profiles.map((p, i) => (
                <div key={p.id} style={{
                  display: "grid", gridTemplateColumns: "1fr 1.5fr 1.3fr 80px",
                  padding: "14px 20px", alignItems: "center",
                  borderBottom: i < profiles.length - 1 ? `1px solid ${C.border}` : "none",
                  background: p.is_admin ? C.card : "transparent",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{
                      width: 30, height: 30, borderRadius: "50%",
                      background: p.is_admin
                        ? `linear-gradient(135deg,${C.purple},${C.blue})`
                        : `linear-gradient(135deg,${C.accent},${C.blue})`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 13, fontWeight: 700, color: "#000",
                    }}>{p.username?.[0]?.toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{p.username}</div>
                      {p.is_admin && (
                        <div style={{
                          fontSize: 10, color: C.purple, fontWeight: 700,
                          background: C.purple + "22", borderRadius: 4,
                          padding: "1px 6px", display: "inline-block",
                        }}>ADMIN</div>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: C.muted }}>{p.email}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>
                    {new Date(p.created_at).toLocaleString("vi-VN")}
                  </div>
                  <div>
                    {!p.is_admin && (
                      <button
                        onClick={() => handleDelete(p.id, p.username)}
                        disabled={deleting === p.id}
                        style={{
                          background: "#ff456018", border: `1px solid #ff456033`,
                          color: C.sell, borderRadius: 6, padding: "5px 10px",
                          cursor: "pointer", fontSize: 12, fontWeight: 600,
                        }}
                      >
                        {deleting === p.id ? "..." : "Xóa"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
