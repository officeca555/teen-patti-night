// Teen Patti Night. Start with: node server.js   (no installs needed)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { Game, id, VARIANTS } = require('./public/engine.js');
const PORT = process.env.PORT || 3000, PUB = path.join(__dirname, 'public'), rooms = new Map();
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2', webp: 'image/webp' };
const FILES = new Map(fs.readdirSync(PUB).map(f => ['/' + f, { body: fs.readFileSync(path.join(PUB, f)), type: TYPES[f.split('.').pop()] }]));
const lan = () => Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter(x => x.family === 'IPv4' && !x.internal).map(x => ({ n, ip: x.address })))
  .sort((a, b) => rate(b) - rate(a))[0]?.ip || 'localhost';
const rate = x => (/^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.ip) ? 2 : 0) + (/wi-?fi|wlan|en0/i.test(x.n) ? 2 : 0) - (/veth|docker|vmware|virtual|vbox|wsl|tailscale/i.test(x.n) ? 5 : 0);
// The address phones should open: PUBLIC_URL if set, this computer's Wi-Fi address if the wall was opened as localhost, else the same site
function base(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const h = req.headers.host || 'localhost:' + PORT, name = h.replace(/:\d+$/, '');
  if (['localhost', '127.0.0.1', '[::1]'].includes(name)) return `http://${lan()}:${PORT}`;
  return `${(req.headers['x-forwarded-proto'] || 'http').split(',')[0]}://${h}`;
}
const send = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const push = r => { const now = Date.now(); for (const c of r.live) c.res.write(`data: ${JSON.stringify(r.game.view(c.pid, now))}\n\n`); };
function body(req) { return new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 2000) { no(new Error('Too long')); req.destroy(); } }); req.on('end', () => { try { const o = JSON.parse(s || '{}'); ok(o && typeof o === 'object' ? o : {}); } catch { no(new Error('Bad request')); } }); req.on('error', no); }); }

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), p = u.pathname; res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer');
    if (p === '/healthz') return send(res, 200, { ok: true });
    if (p === '/api/new' && req.method === 'POST') {
      if (rooms.size >= 500) return send(res, 503, { error: 'Too many tables are open. Try again later.' });
      let code; do code = Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join(''); while (rooms.has(code));
      const r = { game: new Game(), key: id(), live: new Set(), used: Date.now() }; rooms.set(code, r); return send(res, 200, { code, key: r.key, url: `${base(req)}/${code}` });
    }
    const m = p.match(/^\/api\/([A-Z]{4})(?:\/(live|join|act))?$/);
    if (m) {
      const r = rooms.get(m[1]), now = Date.now(); if (!r) return send(res, 404, { error: 'This table has closed.' }); const g = r.game;
      if (!m[2]) return send(res, 200, { ok: true });
      if (m[2] === 'live') {
        const wall = u.searchParams.get('key') === r.key, pid = g.byKey(u.searchParams.get('id'))?.id; if (!wall && !pid) { res.writeHead(200, { 'content-type': 'text/event-stream' }); return res.end('data: {}\n\n'); }
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' });
        const c = { res, pid: wall ? null : pid }; r.live.add(c); res.write(`retry: 1500\ndata: ${JSON.stringify(g.view(c.pid, now))}\n\n`); req.on('close', () => r.live.delete(c)); return;
      }
      if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
      const b = await body(req); r.used = now;
      try {
        if (m[2] === 'join') { const q = g.join(b.name, b.face); push(r); return send(res, 200, { id: q.key }); }
        const me = g.byKey(b.id), host = b.key === r.key || (me && g.host() === me);
        if (['start', 'bot', 'lobby', 'set', 'next', 'end', 'kick'].includes(b.t)) {
          if (!host) return send(res, 403, { error: 'Only the host can do that.' });
          if (b.t === 'start') g.start(now);
          if (b.t === 'bot' && ['lobby', 'over'].includes(g.phase)) g.addBot();
          if (b.t === 'lobby' && g.phase === 'over') g.phase = 'lobby';
          if (b.t === 'kick') g.leave(b.who);
          if (b.t === 'next') g.next(now);
          if (b.t === 'end' && ['bet', 'side', 'show'].includes(g.phase)) g.stop();
          if (b.t === 'set' && g.phase === 'lobby') { if (b.k === 'variant' && Object.hasOwn(VARIANTS, b.v)) g.set.variant = b.v; if (b.k === 'hands' && [5, 10, 20, 40].includes(b.v)) g.set.hands = b.v; }
        } else if (me) g.act(me.id, b, now);
      } catch (e) { return send(res, 400, { error: e.message }); }
      push(r); return send(res, 200, { ok: true });
    }
    const f = p === '/' ? FILES.get('/wall.html') : /^\/[A-Z]{4}$/.test(p) ? FILES.get('/play.html') : FILES.get(p);
    if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': f.type, 'cache-control': /font|image/.test(f.type) ? 'max-age=604800' : 'no-cache' }); res.end(f.body);
  } catch (e) { if (!res.headersSent) send(res, 400, { error: 'Bad request' }); }
});
setInterval(() => { const now = Date.now(); for (const [code, r] of rooms) { if (r.game.tick(now)) push(r); if (!r.live.size && now - r.used > 2 * 3600e3) rooms.delete(code); } }, 200);
setInterval(() => { for (const r of rooms.values()) for (const c of r.live) c.res.write(': hi\n\n'); }, 20000);
server.listen(PORT, () => console.log(`\nTeen Patti Night is ready.\n\n  On this computer, open:  http://localhost:${PORT}\n  Phones join from:        http://${lan()}:${PORT} (scan the code on the wall)\n`));
