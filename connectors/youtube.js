// YouTube live chat via youtube-chat. You just give a handle/username
// (e.g. "@your_youtube_handle") and we resolve it to a channel id automatically.
// Also accepts a channel id, a channel URL, or a legacy { channelId, liveId }.
const { LiveChat } = require('youtube-chat');
const { resolveYouTubeChannelId } = require('./lookup');

module.exports = async function startYouTube(cfg, onMessage) {
  if (!cfg) return;

  // Accept either a plain username string or a { channelId, liveId } object.
  let liveId = null;
  let source = cfg;
  if (typeof cfg === 'object') {
    liveId = cfg.liveId || null;
    source = cfg.channelId || cfg.handle || cfg.username || '';
  }

  function startWith(liveChat, label) {
    liveChat.on('chat', (item) => {
      const message = (item.message || [])
        .map((part) => part.text || part.emojiText || '')
        .join('');
      onMessage({
        platform: 'youtube',
        user: item.author && item.author.name ? item.author.name : 'YouTube',
        color: null,
        message,
      });
    });
    liveChat.on('error', (e) => console.error('[youtube]', (e && e.message) || e));
    liveChat
      .start()
      .then((ok) =>
        console.log(ok ? `[youtube] connected (${label})` : '[youtube] no live chat found')
      )
      .catch((e) => console.error('[youtube]', e.message || e));
  }

  if (liveId) {
    return startWith(new LiveChat({ liveId }), `liveId ${liveId}`);
  }
  if (!source) return;

  const channelId = await resolveYouTubeChannelId(source);
  if (!channelId) {
    console.error('[youtube] could not resolve a channel from:', source);
    return;
  }
  console.log(`[youtube] resolved ${source} -> ${channelId}`);
  startWith(new LiveChat({ channelId }), channelId);
};
