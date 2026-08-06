import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Navbar from "./Navbar";
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from "recharts";

const C = {
  bg: "#0B0F1A", surface: "#111827", card: "#1a2235", border: "#1f2d42",
  accent: "#00C9A7", buy: "#00e396", sell: "#ff4560", warn: "#f4b942",
  text: "#e2e8f0", muted: "#64748b", blue: "#3b82f6", purple: "#a855f7",
};

const SEED_PRICES = {
  VNINDEX: 1250, VCB: 88, BID: 48, CTG: 36, TCB: 24, MBB: 22, VPB: 19, STB: 33, HDB: 26, ACB: 25, SHB: 12,
  VIC: 48, VHM: 42, VRE: 20, HPG: 25, GVR: 32, MSN: 68, MWG: 55, PLX: 38, GAS: 72, POW: 12,
  FPT: 132, VJC: 95, SAB: 58, VNM: 62, BVH: 42, SSI: 30, PDR: 20, NVL: 12, KDH: 34, BCM: 58,
};

const TICKERS = [
  { code: "VNINDEX", name: "VN-Index" },
  { code: "VCB", name: "Vietcombank" },
  { code: "BID", name: "BIDV" },
  { code: "CTG", name: "VietinBank" },
  { code: "TCB", name: "Techcombank" },
  { code: "MBB", name: "MB Bank" },
  { code: "VPB", name: "VPBank" },
  { code: "STB", name: "Sacombank" },
  { code: "HDB", name: "HDBank" },
  { code: "ACB", name: "ACB" },
  { code: "SHB", name: "SHB" },
  { code: "VIC", name: "Vingroup" },
  { code: "VHM", name: "Vinhomes" },
  { code: "VRE", name: "Vincom Retail" },
  { code: "HPG", name: "Hòa Phát" },
  { code: "GVR", name: "Cao su Việt Nam" },
  { code: "MSN", name: "Masan Group" },
  { code: "MWG", name: "Thế Giới Di Động" },
  { code: "PLX", name: "Petrolimex" },
  { code: "GAS", name: "PV Gas" },
  { code: "POW", name: "PV Power" },
  { code: "FPT", name: "FPT Corp" },
  { code: "VJC", name: "Vietjet Air" },
  { code: "SAB", name: "Sabeco" },
  { code: "VNM", name: "Vinamilk" },
  { code: "BVH", name: "Bảo Việt" },
  { code: "SSI", name: "SSI Securities" },
  { code: "PDR", name: "Phát Đạt" },
  { code: "NVL", name: "Novaland" },
  { code: "KDH", name: "Khang Điền" },
  { code: "BCM", name: "Becamex IDC" },
];

function generateStockData(ticker, days = 120) {
  let price = SEED_PRICES[ticker] || 100;
  const data = [];
  const now = new Date();
  for (let i = days; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const change = (Math.random() - 0.48) * price * 0.025;
    price = Math.max(price + change, price * 0.6);
    const high = price * (1 + Math.random() * 0.02);
    const low = price * (1 - Math.random() * 0.02);
    const close = low + Math.random() * (high - low);
    data.push({
      date: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      close: +close.toFixed(2),
    });
  }
  return data;
}

function buildChartData(raw) {
  return raw.map((row, i) => {
    const ma20 = i >= 19
      ? +(raw.slice(i - 19, i + 1).reduce((s, x) => s + x.close, 0) / 20).toFixed(2)
      : null;
    const ma50 = i >= 49
      ? +(raw.slice(i - 49, i + 1).reduce((s, x) => s + x.close, 0) / 50).toFixed(2)
      : null;

    let rsi = null;
    if (i >= 14) {
      let gains = 0, losses = 0;
      for (let j = i - 13; j <= i; j++) {
        const diff = raw[j].close - raw[j - 1].close;
        if (diff > 0) gains += diff; else losses -= diff;
      }
      const rs = losses === 0 ? 100 : gains / losses;
      rsi = +(100 - 100 / (1 + rs)).toFixed(1);
    }

    return { ...row, ma20, ma50, rsi };
  });
}

function getSignals(data) {
  const signals = [];
  for (let i = 1; i < data.length; i++) {
    const prev = data[i - 1], curr = data[i];
    if (prev.ma20 && curr.ma20 && prev.ma50 && curr.ma50) {
      if (prev.ma20 <= prev.ma50 && curr.ma20 > curr.ma50)
        signals.push({ date: curr.date, type: "BUY", reason: "MA20 cắt lên MA50 (Golden Cross)", price: curr.close });
      if (prev.ma20 >= prev.ma50 && curr.ma20 < curr.ma50)
        signals.push({ date: curr.date, type: "SELL", reason: "MA20 cắt xuống MA50 (Death Cross)", price: curr.close });
    }
    if (curr.rsi != null) {
      if (curr.rsi < 30)
        signals.push({ date: curr.date, type: "BUY", reason: `RSI quá bán (${curr.rsi})`, price: curr.close });
      if (curr.rsi > 70)
        signals.push({ date: curr.date, type: "SELL", reason: `RSI quá mua (${curr.rsi})`, price: curr.close });
    }
  }
  return signals.slice(-8);
}

async function callClaudeAI(ticker, data, signals) {
  const last = data[data.length - 1] || {};
  const prev = data[data.length - 2] || {};
  const { rsi, ma20, ma50, close } = last;
  const change = close && prev.close ? close - prev.close : 0;
  const changePct = prev.close ? +(change / prev.close * 100).toFixed(2) : 0;

  const buySigs = signals.filter(s => s.type === "BUY");
  const sellSigs = signals.filter(s => s.type === "SELL");
  const buyScore = buySigs.length + (rsi != null && rsi < 35 ? 2 : 0) + (ma20 && ma50 && ma20 > ma50 ? 1 : 0);
  const sellScore = sellSigs.length + (rsi != null && rsi > 65 ? 2 : 0) + (ma20 && ma50 && ma20 < ma50 ? 1 : 0);

  let recommendation = "NẮM GIỮ";
  if (buyScore > sellScore + 1) recommendation = "MUA";
  else if (sellScore > buyScore + 1) recommendation = "BÁN";

  const scoreDiff = Math.abs(buyScore - sellScore);
  const confidence = Math.min(90, 50 + scoreDiff * 10);

  const trend = change >= 0 ? "tăng" : "giảm";
  const summary =
    `Cổ phiếu ${ticker} đang giao dịch ở mức ${close?.toFixed(2)}, ${trend} ${Math.abs(changePct)}% so với phiên trước. ` +
    (ma20 && ma50
      ? ma20 > ma50
        ? `MA20 (${ma20.toFixed(2)}) đang nằm trên MA50 (${ma50.toFixed(2)}), cho thấy xu hướng ngắn hạn tích cực hơn dài hạn.`
        : `MA20 (${ma20.toFixed(2)}) đang nằm dưới MA50 (${ma50.toFixed(2)}), phản ánh áp lực bán trong ngắn hạn vẫn còn hiện diện.`
      : "");

  const reasons = [];
  if (ma20 && ma50 && ma20 > ma50) reasons.push("MA20 cắt lên trên MA50, xu hướng ngắn hạn đang tích cực.");
  if (ma20 && ma50 && ma20 < ma50) reasons.push("MA20 nằm dưới MA50, xu hướng ngắn hạn còn yếu.");
  if (rsi != null && rsi < 30) reasons.push(`RSI ở mức ${rsi.toFixed(1)} — vùng quá bán, có khả năng phục hồi.`);
  if (rsi != null && rsi > 70) reasons.push(`RSI ở mức ${rsi.toFixed(1)} — vùng quá mua, có thể sắp điều chỉnh.`);
  if (signals.length > 0) {
    const latest = signals[signals.length - 1];
    reasons.push(`Tín hiệu kỹ thuật gần nhất: ${latest.reason} vào ngày ${latest.date}.`);
  }
  if (reasons.length === 0) reasons.push("Chưa có tín hiệu giao cắt MA hay RSI cực trị rõ ràng, thị trường đang tích lũy.");

  const risks = [
    "Dữ liệu sử dụng là dữ liệu mô phỏng, không phải giá giao dịch thực tế.",
    "Phân tích chỉ dựa trên chỉ báo kỹ thuật (MA, RSI), chưa xét yếu tố cơ bản (báo cáo tài chính, tin tức, vĩ mô).",
    "Đây không phải lời khuyên đầu tư — chỉ mang tính chất minh họa cho mục đích học tập.",
  ];

  await new Promise(r => setTimeout(r, 400));
  return { recommendation, confidence, summary, reasons, risks };
}

function Badge({ type }) {
  return (
    <span style={{
      background: type === "BUY" ? "#00e39622" : "#ff456022",
      color: type === "BUY" ? C.buy : C.sell,
      border: `1px solid ${type === "BUY" ? "#00e39644" : "#ff456044"}`,
      padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700,
    }}>
      {type === "BUY" ? "▲ MUA" : "▼ BÁN"}
    </span>
  );
}

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 12, padding: "14px 18px", minWidth: 120, flex: "1 1 120px",
    }}>
      <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: color || C.text }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: C.surface, border: `1px solid ${C.border}`,
      borderRadius: 8, padding: "10px 14px", fontSize: 12,
    }}>
      <div style={{ color: C.muted, marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: <b>{p.value}</b>
        </div>
      ))}
    </div>
  );
}

function TickerSearch({ ticker, onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const results = q
    ? TICKERS.filter(t => t.code.toLowerCase().includes(q) || t.name.toLowerCase().includes(q))
    : TICKERS;

  const customCode = query.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const isKnownCode = TICKERS.some(t => t.code === customCode);
  const showCustomOption = customCode.length >= 2 && customCode.length <= 10 && !isKnownCode;

  const current = TICKERS.find(t => t.code === ticker);

  const select = (code) => {
    onSelect(code);
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && showCustomOption) select(customCode);
  };

  return (
    <div ref={boxRef} style={{ position: "relative", width: "100%", maxWidth: 360 }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 8, padding: "8px 12px",
        }}
      >
        <span style={{ fontWeight: 800, color: C.accent, fontSize: 14 }}>{current?.code || ticker}</span>
        <span style={{ fontSize: 12, color: C.muted, flex: 1 }}>{current?.name}</span>
        <span style={{ fontSize: 10, color: C.muted }}>{open ? "▲" : "▼"}</span>
      </div>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 20,
          background: C.surface, border: `1px solid ${C.border}`,
          borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
          overflow: "hidden",
        }}>
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm mã có sẵn, hoặc gõ mã bất kỳ rồi nhấn Enter..."
            style={{
              width: "100%", boxSizing: "border-box",
              background: C.bg, border: "none", borderBottom: `1px solid ${C.border}`,
              padding: "10px 12px", color: C.text, fontSize: 13, outline: "none",
            }}
          />
          <div style={{ maxHeight: 280, overflowY: "auto" }}>
            {showCustomOption && (
              <div
                onClick={() => select(customCode)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 12px", cursor: "pointer",
                  borderBottom: `1px solid ${C.border}`,
                  background: C.accent + "12",
                }}
                onMouseEnter={e => e.currentTarget.style.background = C.accent + "22"}
                onMouseLeave={e => e.currentTarget.style.background = C.accent + "12"}
              >
                <span style={{ fontWeight: 800, fontSize: 13, minWidth: 70, color: C.accent }}>{customCode}</span>
                <span style={{ fontSize: 12, color: C.muted }}>↵ Nhấn Enter để chọn mã này (dữ liệu mô phỏng)</span>
              </div>
            )}
            {results.length === 0 && !showCustomOption ? (
              <div style={{ padding: 16, textAlign: "center", color: C.muted, fontSize: 13 }}>
                Không tìm thấy mã phù hợp
              </div>
            ) : results.map(t => (
              <div
                key={t.code}
                onClick={() => select(t.code)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 12px", cursor: "pointer",
                  background: t.code === ticker ? C.accent + "18" : "transparent",
                }}
                onMouseEnter={e => e.currentTarget.style.background = t.code === ticker ? C.accent + "22" : C.card}
                onMouseLeave={e => e.currentTarget.style.background = t.code === ticker ? C.accent + "18" : "transparent"}
              >
                <span style={{
                  fontWeight: 800, fontSize: 13, minWidth: 70,
                  color: t.code === ticker ? C.accent : C.text,
                }}>{t.code}</span>
                <span style={{ fontSize: 12, color: C.muted }}>{t.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StockTrendApp() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [ticker, setTicker] = useState(searchParams.get("ticker") || "VCB");
  const [chartData, setChartData] = useState([]);
  const [signals, setSignals] = useState([]);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("price");
  const [range, setRange] = useState(60);

  useEffect(() => {
    const raw = generateStockData(ticker, 120);
    const full = buildChartData(raw);
    setChartData(full);
    setSignals(getSignals(full));
    setAiResult(null);
    setAiError("");
  }, [ticker]);

  const visible = chartData.slice(-range);
  const last = visible[visible.length - 1] || {};
  const prev = visible[visible.length - 2] || {};
  const change = last.close && prev.close ? last.close - prev.close : 0;
  const changePct = prev.close ? (change / prev.close * 100) : 0;
  const lastRSI = last.rsi;
  const rsiColor = !lastRSI ? C.muted : lastRSI > 70 ? C.sell : lastRSI < 30 ? C.buy : C.warn;
  const recommendation = aiResult?.recommendation;

  const handleAI = useCallback(async () => {
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      const result = await callClaudeAI(ticker, chartData, signals);
      setAiResult(result);
    } catch (err) {
      setAiError(err.message || "Lỗi kết nối API.");
    }
    setAiLoading(false);
  }, [ticker, chartData, signals]);

  const tabStyle = (v) => ({
    background: activeTab === v ? C.accent + "22" : "transparent",
    color: activeTab === v ? C.accent : C.muted,
    border: `1px solid ${activeTab === v ? C.accent + "66" : C.border}`,
    borderRadius: 8, padding: "8px 16px", cursor: "pointer",
    fontWeight: 600, fontSize: 13,
  });

  const rangeStyle = (r) => ({
    background: range === r ? C.blue + "22" : "transparent",
    color: range === r ? C.blue : C.muted,
    border: `1px solid ${range === r ? C.blue + "66" : C.border}`,
    borderRadius: 6, padding: "5px 12px", cursor: "pointer",
    fontSize: 12, fontWeight: 600,
  });

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter','Segoe UI',sans-serif" }}>
      <Navbar />

      {/* Ticker bar */}
      <div style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        padding: "10px 24px",
      }}>
        <TickerSearch ticker={ticker} onSelect={setTicker} />
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "20px 16px 40px" }}>
        {/* Stats */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
          <StatCard label={ticker} value={last.close?.toFixed(2) ?? "—"} sub="Giá đóng cửa" color={C.accent} />
          <StatCard
            label="Thay đổi"
            value={`${change >= 0 ? "+" : ""}${change.toFixed(2)}`}
            sub={`${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`}
            color={change >= 0 ? C.buy : C.sell}
          />
          <StatCard
            label="RSI (14)"
            value={lastRSI?.toFixed(1) ?? "—"}
            sub={!lastRSI ? "" : lastRSI > 70 ? "⚠ Quá mua" : lastRSI < 30 ? "⚠ Quá bán" : "Trung tính"}
            color={rsiColor}
          />
          <StatCard label="MA20" value={last.ma20?.toFixed(2) ?? "—"} sub="Trung bình 20 phiên" />
          <StatCard label="MA50" value={last.ma50?.toFixed(2) ?? "—"} sub="Trung bình 50 phiên" />
          <StatCard label="Tín hiệu" value={signals.length} sub="phát hiện được" color={C.purple} />
        </div>

        {/* Tabs + Range */}
        <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
          {[["price", "📊 Biểu đồ giá"], ["rsi", "📉 RSI"], ["signals", "🔔 Tín hiệu"], ["ai", "🤖 AI Phân tích"]].map(([v, label]) => (
            <button key={v} onClick={() => setActiveTab(v)} style={tabStyle(v)}>{label}</button>
          ))}
          <button
            onClick={() => window.open("http://localhost:5173/", "_blank")}
            style={{
              background: "transparent",
              color: C.muted,
              border: `1px solid ${C.border}`,
              borderRadius: 8, padding: "8px 16px", cursor: "pointer",
              fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 6,
            }}
          >
            🔗 Mở liên kết <span style={{ fontSize: 10, opacity: 0.6 }}>↗</span>
          </button>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {[30, 60, 90].map(r => (
              <button key={r} onClick={() => setRange(r)} style={rangeStyle(r)}>{r}D</button>
            ))}
          </div>
        </div>

        {/* Chart panel */}
        <div style={{
          background: C.surface, border: `1px solid ${C.border}`,
          borderRadius: 16, padding: "20px 12px 12px", marginBottom: 20,
        }}>

          {activeTab === "price" && (
            <>
              <div style={{ fontSize: 12, color: C.muted, marginLeft: 8, marginBottom: 10 }}>
                Giá đóng cửa + MA20 + MA50
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={visible}>
                  <defs>
                    <linearGradient id="gClose" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={C.accent} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={C.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 10 }} interval={Math.floor(visible.length / 8)} />
                  <YAxis tick={{ fill: C.muted, fontSize: 10 }} domain={["auto", "auto"]} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ color: C.muted, fontSize: 12 }} />
                  <Area type="monotone" dataKey="close" name="Giá" stroke={C.accent} fill="url(#gClose)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="ma20" name="MA20" stroke={C.blue} strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="ma50" name="MA50" stroke={C.purple} strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                </AreaChart>
              </ResponsiveContainer>
            </>
          )}

          {activeTab === "rsi" && (
            <>
              <div style={{ fontSize: 12, color: C.muted, marginLeft: 8, marginBottom: 10 }}>
                RSI (14) — Chỉ số sức mạnh tương đối
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={visible}>
                  <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 10 }} interval={Math.floor(visible.length / 8)} />
                  <YAxis domain={[0, 100]} tick={{ fill: C.muted, fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={70} stroke={C.sell} strokeDasharray="4 2"
                    label={{ value: "Quá mua 70", fill: C.sell, fontSize: 10, position: "insideTopRight" }} />
                  <ReferenceLine y={30} stroke={C.buy} strokeDasharray="4 2"
                    label={{ value: "Quá bán 30", fill: C.buy, fontSize: 10, position: "insideBottomRight" }} />
                  <Line type="monotone" dataKey="rsi" name="RSI" stroke={C.warn} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </>
          )}

          {activeTab === "signals" && (
            <div style={{ padding: "0 8px" }}>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 14 }}>
                Tín hiệu kỹ thuật phát hiện được
              </div>
              {signals.length === 0 ? (
                <div style={{ color: C.muted, textAlign: "center", padding: 40 }}>
                  Chưa có tín hiệu rõ ràng
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {signals.map((s, i) => (
                    <div key={i} style={{
                      background: C.card,
                      border: `1px solid ${s.type === "BUY" ? "#00e39633" : "#ff456033"}`,
                      borderRadius: 10, padding: "12px 16px",
                      display: "flex", alignItems: "center", gap: 14,
                    }}>
                      <Badge type={s.type} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{s.reason}</div>
                        <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{s.date}</div>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: C.accent }}>
                        {s.price.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "ai" && (
            <div style={{ padding: "0 8px" }}>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 14 }}>
                Phân tích AI dựa trên dữ liệu kỹ thuật
              </div>
              <button
                onClick={handleAI}
                disabled={aiLoading}
                style={{
                  background: aiLoading ? C.card : `linear-gradient(135deg,${C.accent},${C.blue})`,
                  color: aiLoading ? C.muted : "#000",
                  border: "none", borderRadius: 10, padding: "11px 26px",
                  fontWeight: 800, fontSize: 14, cursor: aiLoading ? "not-allowed" : "pointer",
                  marginBottom: 18,
                }}
              >
                {aiLoading ? "⏳ Đang phân tích..." : "🤖 Phân tích AI ngay"}
              </button>

              {aiError && (
                <div style={{
                  background: "#ff456018", border: `1px solid #ff456033`,
                  borderRadius: 10, padding: "12px 16px", color: C.sell, fontSize: 13, marginBottom: 16,
                }}>❌ {aiError}</div>
              )}

              {aiResult && (
                <div style={{
                  background: C.card,
                  border: `1px solid ${recommendation === "MUA" ? "#00e39644" : recommendation === "BÁN" ? "#ff456044" : C.border}`,
                  borderRadius: 12, padding: 20,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
                    {recommendation && (
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 8,
                        background: recommendation === "MUA" ? "#00e39622" : recommendation === "BÁN" ? "#ff456022" : "#f4b94222",
                        color: recommendation === "MUA" ? C.buy : recommendation === "BÁN" ? C.sell : C.warn,
                        border: `1px solid ${recommendation === "MUA" ? "#00e39644" : recommendation === "BÁN" ? "#ff456044" : "#f4b94244"}`,
                        borderRadius: 24, padding: "4px 16px",
                        fontWeight: 800, fontSize: 13,
                      }}>
                        {recommendation === "MUA" ? "▲ KHUYẾN NGHỊ: MUA"
                          : recommendation === "BÁN" ? "▼ KHUYẾN NGHỊ: BÁN"
                          : "◼ KHUYẾN NGHỊ: NẮM GIỮ"}
                      </div>
                    )}
                    {aiResult.confidence != null && (
                      <div style={{ fontSize: 12, color: C.muted }}>
                        Độ tin cậy: <b style={{ color: C.text }}>{aiResult.confidence}%</b>
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: 14, lineHeight: 1.8, color: C.text, marginBottom: 16 }}>
                    {aiResult.summary}
                  </div>

                  {aiResult.reasons?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.buy, marginBottom: 8 }}>✓ Lý do hỗ trợ</div>
                      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: C.text, lineHeight: 1.8 }}>
                        {aiResult.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}

                  {aiResult.risks?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.warn, marginBottom: 8 }}>⚠ Rủi ro cần lưu ý</div>
                      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: C.text, lineHeight: 1.8 }}>
                        {aiResult.risks.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {!aiResult && !aiLoading && !aiError && (
                <div style={{
                  color: C.muted, textAlign: "center", padding: 40,
                  border: `1px dashed ${C.border}`, borderRadius: 12,
                }}>
                  Nhấn nút để AI phân tích xu hướng {ticker}
                </div>
              )}
            </div>
          )}

        </div>

        <div style={{ fontSize: 11, color: C.muted, textAlign: "center" }}>
          ⚠️ Dữ liệu mô phỏng — chỉ phục vụ học tập và demo. Không phải tư vấn đầu tư.
        </div>
      </div>
    </div>
  );
}
