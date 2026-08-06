Render deployment steps (Quick)

1. Create a new Web Service on Render (https://dashboard.render.com/new)
2. Connect your GitHub repo and select the branch.
3. Build command: `npm ci && npm run build` (optional if you prefer to build in deploy)
4. Start command: `node server.js` 
5. Set the Environment variables in Render: `JWT_SECRET`, `FRONTEND_URL` (your Cloudflare URL), `GMAIL_USER`, `GMAIL_APP_PASSWORD` if using email.
6. Deploy and copy the public URL (e.g., `https://stock-trend-backend.onrender.com`).

After you have the public URL:
- Edit `wrangler.toml` and set:

[vars]
API_BASE = "https://stock-trend-backend.onrender.com"

- Re-run:

npm run build
npx wrangler deploy

Then test login on the Worker URL.
