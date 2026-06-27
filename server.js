// MultiChat — merges TikTok + Twitch + Kick + YouTube live chat into one
// Twitch-style overlay served at http://localhost:<port> for OBS.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const config = require('./config.json');
const startTwitch = require('./connectors/twitch');
const startYouTube = require('./connectors/youtube');
const startKick = require('./connectors/kick');
const startTikTok = require('./connectors/tiktok');

const PORT = config.port || 8787;
const PUBLIC_DIR = path.join(__dirname, 'public');
const clients = new Set();

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const server = http.createServer((req, res) => {
  const rel = req.url === '/' ? '/overlay.html' : req.url.split('?')[0];
  const fp = path.join(PUBLIC_DIR, rel);
  if (!fp.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('forbidden');
  }
  fs.readFile(fp, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fp)] || 'text/plain' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
});

function broadcast(msg) {
  if (!msg || !msg.message) return;
  const data = JSON.stringify(msg);
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(data);
  }
  console.log(`[${msg.platform}] ${msg.user}: ${msg.message}`);
}

server.listen(PORT, () => {
  console.log(`\nMultiChat overlay  →  http://localhost:${PORT}`);
  console.log('Add this URL as a Browser Source (or Custom Browser Dock) in OBS.\n');
  startTwitch(config.twitch, broadcast);
  startYouTube(config.youtube, broadcast);
  startKick(config.kick, broadcast);
  startTikTok(config.tiktok, broadcast);
});
