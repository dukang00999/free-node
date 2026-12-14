# free-node

Free node service deployed on Railway (US West / Singapore).

## Run

- Entry: `server.js` (`package.json` start: `node server.js`)
- Install/start: `npm install` then `npm start`

## Environment variables

Set these in each Railway project (do not commit secret values):

- `UUID` — VLESS user UUID (same value in both projects)
- `US_HOST=free-node-production.up.railway.app`
- `SG_HOST=free-node-production-7fac18a2.up.railway.app`
- `PORT` — provided by Railway

## Endpoints

- `GET /` — health check, returns `ok`
- `GET /sub` — base64 subscription containing two VLESS (WebSocket + TLS, port 443) links: US West and Singapore
