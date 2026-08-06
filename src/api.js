const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.MODE === 'development' ? 'http://localhost:3001' : '')

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("token")
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`

  const url = API_BASE ? `${API_BASE}${path}` : path
  const res = await fetch(url, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = data?.error || data?.message || 'Đã có lỗi xảy ra'
    throw new Error(message)
  }
  return data
}
