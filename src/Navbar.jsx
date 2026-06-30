import { Link, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "./AuthContext"

const C = {
  bg: "#0B0F1A", surface: "#111827", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b",
  blue: "#3b82f6", purple: "#a855f7", sell: "#ff4560", warn: "#f4b942",
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { to: "/", label: "📊 Dashboard" },
    { to: "/market", label: "🌐 Thị trường" },
    ...(user?.is_admin ? [{ to: "/admin", label: "🛡️ Admin" }] : []),
  ]

  const isActive = (to) => to === "/" ? location.pathname === "/" : location.pathname.startsWith(to)

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  return (
    <div style={{
      background: C.surface, borderBottom: `1px solid ${C.border}`,
      padding: "0 24px", display: "flex", alignItems: "center",
      justifyContent: "space-between", gap: 12, flexWrap: "wrap",
      position: "sticky", top: 0, zIndex: 100,
    }}>
      {/* Logo */}
      <Link to="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10, padding: "12px 0" }}>
        <div style={{
          background: `linear-gradient(135deg,${C.accent},${C.blue})`,
          width: 36, height: 36, borderRadius: 10,
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
        }}>📈</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 17, color: C.text }}>TrendIQ</div>
          <div style={{ fontSize: 11, color: C.muted }}>Phân tích xu hướng cổ phiếu</div>
        </div>
      </Link>

      {/* Nav links */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {navItems.map(({ to, label }) => (
          <Link
            key={to}
            to={to}
            style={{
              textDecoration: "none",
              background: isActive(to) ? C.accent + "22" : "transparent",
              color: isActive(to) ? C.accent : C.muted,
              border: `1px solid ${isActive(to) ? C.accent + "66" : C.border}`,
              borderRadius: 8, padding: "8px 14px",
              fontWeight: 600, fontSize: 13,
            }}
          >
            {label}
          </Link>
        ))}
        <a
          href="http://localhost:5173/"
          target="_blank"
          rel="noreferrer"
          style={{
            textDecoration: "none",
            background: "transparent", color: C.muted,
            border: `1px solid ${C.border}`,
            borderRadius: 8, padding: "8px 14px",
            fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 4,
          }}
        >
          🔗 Liên kết <span style={{ fontSize: 10, opacity: 0.6 }}>↗</span>
        </a>
      </div>

      {/* User */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 0" }}>
        <Link to="/profile" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{
            width: 30, height: 30, borderRadius: "50%",
            background: `linear-gradient(135deg,${C.accent},${C.blue})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 13, fontWeight: 700, color: "#000",
          }}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <span style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>{user?.username}</span>
        </Link>
        <button
          onClick={handleLogout}
          style={{
            background: "transparent", border: `1px solid ${C.border}`,
            color: C.muted, borderRadius: 8, padding: "6px 12px",
            cursor: "pointer", fontSize: 12, fontWeight: 600,
          }}
        >
          Đăng xuất
        </button>
      </div>
    </div>
  )
}
