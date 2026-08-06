export const API_BASE = "http://localhost:3001"

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("token")
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Đã có lỗi xảy ra")
  return data
}
