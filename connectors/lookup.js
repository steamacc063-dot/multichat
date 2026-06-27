// Helpers so you only ever type a username — pasted URLs / @ / channel ids
// all get normalized, and YouTube handles get resolved to a channel id.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0 Safari/537.36';

// Strip a pasted profile URL / leading @ / trailing path down to a bare name.
//   "https://twitch.tv/foo?x=1" -> "foo"   "@foo" -> "foo"
function normalizeUsername(input, host) {
  if (!input) return '';
  let s = String(input).trim();
  s = s.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  if (host && s.toLowerCase().startsWith(host)) s = s.slice(host.length);
  s = s.replace(/^\/+/, '');     // leading slashes left from the host
  s = s.replace(/[/?#].*$/, ''); // anything after the username
  s = s.replace(/^@/, '');
  return s.trim();
}

// Resolve a YouTube handle / URL / channel id into a "UC…" channel id.
// Prefers externalId / canonical link (the page's own channel) over the first
// "channelId" match, which is often a featured/other channel.
async function resolveYouTubeChannelId(input) {
  if (!input) return null;
  const raw = String(input).trim();
  if (/^UC[A-Za-z0-9_-]{22}$/.test(raw)) return raw; // already a channel id

  let url;
  if (/^https?:\/\//i.test(raw)) url = raw;
  else if (raw.startsWith('@')) url = `https://www.youtube.com/${raw}`;
  else url = `https://www.youtube.com/@${raw}`;
  url += (url.includes('?') ? '&' : '?') + 'ucbcb=1'; // skip cookie-consent page

  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US' },
    redirect: 'follow',
  });
  const html = await res.text();
  const m =
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/) ||
    html.match(/\/channel\/(UC[A-Za-z0-9_-]{22})/);
  return m ? m[1] : null;
}

module.exports = { normalizeUsername, resolveYouTubeChannelId };
