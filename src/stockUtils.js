export function generateStockData(ticker, days = 120) {
  const seeds = { VNINDEX: 1200, VIC: 48, VHM: 42, VCB: 88, HPG: 25, MWG: 55 }
  let price = seeds[ticker] || 100
  const data = []
  const now = new Date()
  for (let i = days; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const change = (Math.random() - 0.48) * price * 0.025
    price = Math.max(price + change, price * 0.6)
    const high = price * (1 + Math.random() * 0.02)
    const low = price * (1 - Math.random() * 0.02)
    const close = low + Math.random() * (high - low)
    data.push({
      date: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      close: +close.toFixed(2),
    })
  }
  return data
}
