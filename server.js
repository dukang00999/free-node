const http = require('http');
const net = require('net');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const UUID = (process.env.UUID || '00000000-0000-4000-8000-000000000001').replace(/-/g, '');
const US_HOST = process.env.US_HOST || '';
const SG_HOST = process.env.SG_HOST || '';

function nodeLink(host, name) {
  const uuid = process.env.UUID || '00000000-0000-4000-8000-000000000001';
  return `vless://${uuid}@${host}:443?encryption=none&security=tls&type=ws&host=${host}&path=%2Fws#${encodeURIComponent(name)}`;
}

const server = http.createServer((req, res) => {
  if (req.url === '/' ) { res.writeHead(200, {'Content-Type':'text/plain'}); return res.end('ok'); }
  if (req.url === '/sub') {
    const lines = [];
    if (US_HOST) lines.push(nodeLink(US_HOST, '美国加利福尼亚机房'));
    if (SG_HOST) lines.push(nodeLink(SG_HOST, '新加坡机房'));
    res.writeHead(200, {'Content-Type':'text/plain'});
    return res.end(Buffer.from(lines.join('\n')).toString('base64'));
  }
  res.writeHead(404); res.end('not found');
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  ws.once('message', (msg) => {
    try {
      const buf = Buffer.from(msg);
      // VLESS: version(1) uuid(16) addonLen(1) addon cmd(1) port(2) addrType(1) addr...
      if (buf.length < 24) return ws.close();
      const uuidHex = buf.subarray(1, 17).toString('hex');
      if (uuidHex !== UUID) return ws.close();
      let offset = 17;
      const addonLen = buf[offset]; offset += 1 + addonLen;
      const cmd = buf[offset]; offset += 1;
      if (cmd !== 1) return ws.close(); // TCP only
      const port = buf.readUInt16BE(offset); offset += 2;
      const addrType = buf[offset]; offset += 1;
      let host;
      if (addrType === 1) { host = [...buf.subarray(offset, offset+4)].join('.'); offset += 4; }
      else if (addrType === 2) { const len = buf[offset]; offset += 1; host = buf.subarray(offset, offset+len).toString(); offset += len; }
      else if (addrType === 3) { const parts=[]; for(let i=0;i<8;i++) parts.push(buf.readUInt16BE(offset+i*2).toString(16)); host = parts.join(':'); offset += 16; }
      else return ws.close();
      const payload = buf.subarray(offset);
      const tcp = net.connect(port, host, () => {
        ws.send(Buffer.from([buf[0], 0]));
        if (payload.length) tcp.write(payload);
        ws.on('message', (d) => tcp.write(d));
        tcp.on('data', (d) => { if (ws.readyState === 1) ws.send(d); });
      });
      tcp.on('error', () => ws.close());
      tcp.on('close', () => ws.close());
      ws.on('close', () => tcp.destroy());
    } catch (e) { ws.close(); }
  });
});

server.listen(PORT, () => console.log('listening', PORT));
