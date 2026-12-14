const http = require('http');
const port = process.env.PORT || 3000;
const region = process.env.RAILWAY_REGION || process.env.REGION || 'unknown';
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, service: 'free-node', region, path: req.url, time: new Date().toISOString() }));
}).listen(port, '0.0.0.0', () => console.log('free-node listening on ' + port + ' region=' + region));
