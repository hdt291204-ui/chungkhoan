import { getAssetFromKV } from '@cloudflare/kv-asset-handler'
import manifestJSON from '__STATIC_CONTENT_MANIFEST'

const assetManifest = JSON.parse(manifestJSON)

async function serveAsset(request, env, ctx) {
  return await getAssetFromKV(
    {
      request,
      waitUntil: (promise) => ctx.waitUntil(promise),
    },
    {
      ASSET_NAMESPACE: env.__STATIC_CONTENT,
      ASSET_MANIFEST: assetManifest,
    }
  )
}

function isInvalidApiBase(apiBase) {
  if (!apiBase) return true
  const normalized = apiBase.toLowerCase()
  if (normalized.includes('localhost') || normalized.includes('127.0.0.1')) return true
  if (normalized.includes('your_public_backend_url') || normalized.includes('example.com')) return true
  return false
}

function getApiEndpoint(request, env) {
  const apiBase = env.API_BASE
  if (isInvalidApiBase(apiBase)) return null

  try {
    const url = new URL(request.url)
    const backendUrl = new URL(apiBase)
    url.protocol = backendUrl.protocol
    url.hostname = backendUrl.hostname
    url.port = backendUrl.port
    return url.toString()
  } catch {
    return null
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api')) {
      // If API_BASE is not set to a real backend, provide a lightweight mock
      // auth API using a static `dist/mock-users.json` asset so deployed site
      // can log in for demo purposes.
      if (isInvalidApiBase(env.API_BASE)) {
        // Simple mock: login and me endpoints
        if (url.pathname === '/api/auth/login' && request.method === 'POST') {
          try {
            const body = await request.json()
            const usersReq = new Request(`${url.origin}/mock-users.json`, { method: 'GET' })
            const usersResp = await serveAsset(usersReq, env, ctx)
            const usersText = await usersResp.text()
            const users = JSON.parse(usersText || '[]')
            const user = users.find(u => u.email === (body.email || '').trim().toLowerCase() && u.password === (body.password || ''))
            if (!user) {
              return new Response(JSON.stringify({ error: 'Email hoặc mật khẩu không đúng' }), { status: 401, headers: { 'Content-Type': 'application/json' } })
            }
            const token = `mock-${user.id}`
            return new Response(JSON.stringify({ token, user: { id: user.id, username: user.username, email: user.email, is_admin: !!user.is_admin } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
          } catch (e) {
            return new Response(JSON.stringify({ error: 'Mock login failed', detail: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
          }
        }

        if (url.pathname === '/api/auth/me' && request.method === 'GET') {
          const auth = request.headers.get('authorization') || ''
          const m = auth.match(/^Bearer mock-(\d+)$/)
          if (!m) return new Response(JSON.stringify({ error: 'Chưa đăng nhập' }), { status: 401, headers: { 'Content-Type': 'application/json' } })
          const id = parseInt(m[1], 10)
          try {
            const usersReq = new Request(`${url.origin}/mock-users.json`, { method: 'GET' })
            const usersResp = await serveAsset(usersReq, env, ctx)
            const usersText = await usersResp.text()
            const users = JSON.parse(usersText || '[]')
            const user = users.find(u => u.id === id)
            if (!user) return new Response(JSON.stringify({ error: 'Không tìm thấy người dùng' }), { status: 404, headers: { 'Content-Type': 'application/json' } })
            return new Response(JSON.stringify({ user: { id: user.id, username: user.username, email: user.email, is_admin: !!user.is_admin } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
          } catch (e) {
            return new Response(JSON.stringify({ error: 'Mock me failed', detail: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
          }
        }

        // Other API paths are not mocked
        return new Response(JSON.stringify({ error: 'Backend API not configured on this Worker. Provide a real API_BASE in wrangler.toml.' }), { status: 502, headers: { 'Content-Type': 'application/json' } })
      }

      const apiEndpoint = getApiEndpoint(request, env)
      if (!apiEndpoint) {
        return new Response(JSON.stringify({ error: 'Backend API not configured. Set API_BASE in wrangler.toml to a public URL.' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      try {
        return await fetch(apiEndpoint, request)
      } catch (fetchErr) {
        return new Response(JSON.stringify({ error: 'Failed to reach backend API.', detail: fetchErr.message }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    try {
      return await serveAsset(request, env, ctx)
    } catch (err) {
      console.error('Asset fetch failed:', err)
      if (request.method === 'GET' && request.headers.get('accept')?.includes('text/html')) {
        try {
          const url = new URL(request.url)
          const indexRequest = new Request(`${url.origin}/index.html`, request)
          return await serveAsset(indexRequest, env, ctx)
        } catch (innerErr) {
          console.error('Index fallback failed:', innerErr)
          return new Response(`Worker error:\n${innerErr.stack || innerErr.message}`, {
            status: 500,
            headers: { 'Content-Type': 'text/plain' },
          })
        }
      }
      return new Response(`Worker error:\n${err.stack || err.message}`, {
        status: 500,
        headers: { 'Content-Type': 'text/plain' },
      })
    }
  },
}
