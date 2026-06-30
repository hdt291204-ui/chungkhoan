import { useNavigate } from "react-router-dom"
import { generateStockData } from "./stockUtils"
import Navbar from "./Navbar"

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", text: "#e2e8f0", muted: "#64748b",
  buy: "#00e396", sell: "#ff4560", blue: "#3b82f6", warn: "#f4b942",
}

const TICKERS = ["VNINDEX", "VIC", "VHM", "VCB", "HPG", "MWG"]

export default function MarketPage() {
  const navigate = useNavigate()

  const markets = TICKERS.map(t => {
    const raw = generateStockData(t, 30)
    const last = raw[raw.length - 1]?.close || 0
    const first = raw[0]?.close || 0
    const chg = last - first
    const chgPct = first ? (chg / first * 100) : 0
    const weekRaw = raw.slice(-5)
    const weekChg = weekRaw[weekRaw.length - 1]?.close - weekRaw[0]?.close
    const weekPct = weekRaw[0]?.close ? (weekChg / weekRaw[0].close * 100) : 0
    return { ticker: t, last, chg, chgPct, weekPct, isUp: chg >= 0 }
  })

  const upCount = markets.filter(m => m.isUp).length
  const downCount = markets.length - upCount
  const sentiment = upCount > downCount ? "Tích cực" : upCount < downCount ? "Tiêu cực" : "Trung lập"
  const sentimentColor = upCount > downCount ? C.buy : upCount < downCount ? C.sell : C.warn

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter','Segoe UI',sans-serif" }}>
      <Navbar />

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 16px 40px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.text }}>🌐 Xu hướng thị trường</h2>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Tổng quan 30 ngày gần nhất</div>
        </div>

        {/* Summary cards */}
        <div style={{ display: "flex", gap: 14, marginBottom: 28, flexWrap: "wrap" }}>
          {[
            { label: "Tăng", value: upCount, color: C.buy, icon: "▲" },
            { label: "Giảm", value: downCount, color: C.sell, icon: "▼" },
            { label: "Tâm lý thị trường", value: sentiment, color: sentimentColor, icon: "📡" },
          ].map(s => (
            <div key={s.label} style={{
              background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 14, padding: "16px 22px", flex: "1 1 150px",
            }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>
                {s.icon} {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 100px",
            padding: "10px 20px", borderBottom: `1px solid ${C.border}`,
            fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase",
          }}>
            <div>Mã</div><div>Giá hiện tại</div><div>30 ngày</div><div>7 ngày</div><div></div>
          </div>

          {markets.map((m, i) => (
            <div
              key={m.ticker}
              style={{
                display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 100px",
                padding: "16px 20px", alignItems: "center",
                borderBottom: i < markets.length - 1 ? `1px solid ${C.border}` : "none",
                transition: "background 0.15s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = C.card}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: m.isUp ? "#00e39618" : "#ff456018",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
                }}>
                  {m.isUp ? "📈" : "📉"}
                </div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{m.ticker}</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, color: C.accent }}>{m.last.toFixed(2)}</div>
              <div style={{ fontWeight: 600, color: m.isUp ? C.buy : C.sell }}>
                {m.isUp ? "▲" : "▼"} {Math.abs(m.chgPct).toFixed(2)}%
              </div>
              <div style={{ fontWeight: 600, color: m.weekPct >= 0 ? C.buy : C.sell }}>
                {m.weekPct >= 0 ? "▲" : "▼"} {Math.abs(m.weekPct).toFixed(2)}%
              </div>
              <button
                onClick={() => navigate(`/?ticker=${m.ticker}`)}
                style={{
                  background: C.accent + "22", border: `1px solid ${C.accent}44`,
                  color: C.accent, borderRadius: 8, padding: "6px 12px",
                  cursor: "pointer", fontSize: 12, fontWeight: 700,
                }}
              >
                Xem chi tiết
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 16, fontSize: 11, color: C.muted, textAlign: "center" }}>
          ⚠️ Dữ liệu mô phỏng — chỉ phục vụ học tập và demo.
        </div>
      </div>
    </div>
  )
}
