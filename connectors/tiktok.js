// TikTok LIVE chat via tiktok-live-connector. Only works while the user is
// actually live on TikTok. No login needed for public live chat.
const { WebcastPushConnection } = require('tiktok-live-connector');
const { normalizeUsername } = require('./lookup');

module.exports = function startTikTok(input, onMessage) {
  const handle = normalizeUsername(input, 'tiktok.com');
  if (!handle || handle === 'your_tiktok') return;
  const conn = new WebcastPushConnection(handle);

  conn.on('chat', (d) => {
    onMessage({
      platform: 'tiktok',
      user: d.nickname || d.uniqueId,
      color: null,
      message: d.comment,
    });
  });

  conn.on('disconnected', () => {
    setTimeout(() => conn.connect().catch(() => {}), 5000);
  });

  conn
    .connect()
    .then(() => console.log(`[tiktok] watching @${handle}`))
    .catch((e) => console.error('[tiktok] not live or blocked:', e.message || e));
};
