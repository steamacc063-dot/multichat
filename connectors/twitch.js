// Twitch chat via anonymous IRC (tmi.js). No login/token needed to read.
const tmi = require('tmi.js');
const { normalizeUsername } = require('./lookup');

module.exports = function startTwitch(input, onMessage) {
  const channel = normalizeUsername(input, 'twitch.tv').toLowerCase();
  if (!channel || channel === 'your_twitch_channel') return;

  const client = new tmi.Client({
    connection: { reconnect: true, secure: true },
    channels: [channel],
  });

  client.on('message', (ch, tags, message, self) => {
    if (self) return;
    onMessage({
      platform: 'twitch',
      user: tags['display-name'] || tags.username,
      color: tags.color || null,
      message,
    });
  });

  client.connect().catch((e) => console.error('[twitch]', e.message || e));
  console.log(`[twitch] watching #${channel}`);
};
