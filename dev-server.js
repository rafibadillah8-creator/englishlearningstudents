// Local Development Server (serves static files + /api/chat & /api/tryout)
// Works with any Node >= 18 without Vercel CLI NODE_OPTIONS issues.

const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  });
}

const chatHandler = require('./api/chat.js');
const tryoutHandler = require('./api/tryout.js');
const ttsHandler = require('./api/tts.js');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function wrapRes(nodeRes) {
  const headers = {};
  return {
    statusCode: 200,
    setHeader(k, v) {
      headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(obj) {
      nodeRes.writeHead(this.statusCode, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
      nodeRes.end(JSON.stringify(obj));
      return this;
    },
    send(buf) {
      nodeRes.writeHead(this.statusCode, headers);
      nodeRes.end(buf);
      return this;
    }
  };
}

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath === '/api/chat' || reqPath === '/api/tryout' || reqPath === '/api/tts') {
    let rawBody = '';
    req.on('data', (chunk) => { rawBody += chunk; });
    req.on('end', async () => {
      try {
        req.body = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        req.body = {};
      }
      const handler = reqPath === '/api/chat' ? chatHandler : reqPath === '/api/tts' ? ttsHandler : tryoutHandler;
      await handler(req, wrapRes(res));
    });
    return;
  }

  const safeRel = path.normalize(reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, ''));
  const filePath = path.join(__dirname, safeRel);

  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

function listenWithFallback(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      listenWithFallback(port + 1);
    } else {
      throw err;
    }
  });
  server.listen(port, () => {
    console.log(`Liam AI local server running at http://localhost:${port}`);
  });
}

listenWithFallback(Number(PORT));
