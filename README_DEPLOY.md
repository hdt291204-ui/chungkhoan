Quick deploy checklist

1. Build frontend and deploy Worker:

npm run build
npx wrangler deploy

2. Deploy backend (choose one):
- Render: see DEPLOY_RENDER.md
- Vercel/Heroku/Fly: deploy `server.js` as a Node web service on port 3001 or configured port

3. Update `wrangler.toml` with the actual backend URL under `[vars] API_BASE` and redeploy.

4. Verify login by POST to `https://<your-worker>/api/auth/login`.
