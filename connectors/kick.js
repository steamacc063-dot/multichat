// Kick chat via its public Pusher websocket. We look up the chatroom id
// from the channel slug, then subscribe to its chat events.
//
// Config can be either:
//   "kick": "your_kick_slug"                              (auto-look up the id)
//   "kick": { "slug": "your_kick_slug", "chatroomId": 123 } (skip lookup if Kick's
//                                                        Cloudflare blocks you)
const WebSocket = require('ws');
const { normalizeUsername } = require('./lookup');

const PUSHER_KEY = '32cbd69e4b950bf97679';
const CLUSTER = 'us2';
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/120.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://kick.com/',
};

async function lookupChatroomId(slug) {
  const res = await fetch(`https://kick.com/api/v2/channels/${slug}`, {
    headers: BROWSER_HEADERS,
  });
  if (res.status === 403) {
    throw new Error(
      'Cloudflare blocked the lookup (403). Add a manual chatroomId in config.json, ' +
        'e.g. "kick": { "slug": "' + slug + '", "chatroomId": <id> }'
    );
  }
  const data = await res.json();
  return data.chatroom && data.chatroom.id;
}

module.exports = async function startKick(input, onMessage) {
  // Accept a plain slug string or a { slug, chatroomId } object.
  const rawSlug = typeof input === 'object' && input ? input.slug : input;
  const slug = normalizeUsername(rawSlug, 'kick.com');
  if (!slug || slug === 'your_kick_slug') return;

  let chatroomId = typeof input === 'object' && input ? input.chatroomId : null;
  if (!chatroomId) {
    try {
      chatroomId = await lookupChatroomId(slug);
    } catch (e) {
      console.error('[kick]', e.message || e);
      return;
    }
  }
  if (!chatroomId) {
    console.error('[kick] could not find a chatroom for', slug);
    return;
  }

  function connect() {
    const ws = new WebSocket(
      `wss://ws-${CLUSTER}.pusher.com/app/${PUSHER_KEY}?protocol=7&client=js&version=7.6.0&flash=false`
    );

    ws.on('open', () => {
      ws.send(
        JSON.stringify({
          event: 'pusher:subscribe',
          data: { auth: '', channel: `chatrooms.${chatroomId}.v2` },
        })
      );
      console.log(`[kick] watching ${slug} (chatroom ${chatroomId})`);
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw);
        if (msg.event === 'App\\Events\\ChatMessageEvent') {
          const d = JSON.parse(msg.data);
          onMessage({
            platform: 'kick',
            user: d.sender.username,
            color: d.sender.identity && d.sender.identity.color,
            message: d.content,
          });
        }
      } catch (_) {
        /* ignore non-chat frames */
      }
    });

    ws.on('close', () => setTimeout(connect, 3000));
    ws.on('error', (e) => console.error('[kick]', e.message || e));
  }

  connect();
};
