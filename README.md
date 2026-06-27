# MultiChat

One Twitch-style chat overlay that merges **TikTok + Twitch + Kick + YouTube** live chat into a single feed for OBS.

## Setup

1. Install dependencies (once):

   ```bash
   cd ~/Projects/multichat
   npm install
   ```

2. Create your config from the example, then edit it — **just your usernames**, nothing else to look up. Leave a field empty to skip that platform. Pasted profile URLs and leading `@` are fine too:

   ```bash
   cp config.example.json config.json
   ```

   ```json
   {
     "port": 8787,
     "twitch": "your_twitch_username",
     "kick": "your_kick_slug",
     "tiktok": "your_tiktok_username",
     "youtube": "@your_youtube_handle"
   }
   ```

   - **twitch** — your channel name (after twitch.tv/).
   - **kick** — your channel name (after kick.com/).
   - **tiktok** — your @username (only receives chat while you're live).
   - **youtube** — your @handle. The app auto-resolves it to the channel id for you (a `UC…` id or video id also works).

   ### If Kick can't be found automatically
   Kick sits behind Cloudflare, which sometimes blocks the automatic lookup (you'll see a `403` message). If that happens, open `https://kick.com/<yourname>` in a browser, find the chatroom id (DevTools → Network → the `channels` request → `chatroom.id`), and set it once:

   ```json
   "kick": { "slug": "your_kick_slug", "chatroomId": 123456 }
   ```

3. Start it:

   ```bash
   npm start
   ```

   You'll see `MultiChat overlay → http://localhost:8787`.

## Add to OBS

- **As an on-stream overlay:** Sources → **+** → **Browser** → URL `http://localhost:8787`, Width `400`, Height `600`. Background is transparent.
- **As a monitoring dock:** Docks → **Custom Browser Docks…** → add `http://localhost:8787`.

Keep the `npm start` terminal running while you stream.

## Notes

- **Twitch** works anytime the channel exists. **YouTube / Kick / TikTok** only deliver messages while you are actually live on that platform.
- **TikTok** uses `tiktok-live-connector` and only works during a live broadcast.
- **Kick** reads its public chat websocket; if Cloudflare blocks the channel lookup you'll see a warning and Kick is skipped (the others keep working).
- Each platform fails independently — one being offline never breaks the rest.
