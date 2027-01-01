# Music on Cloudflare Pages

The dock and About artwork open Rashal FM. The collection starts on Naksha with playback paused. Tap a side cover or swipe to change tracks, use the center cover to play or pause, and open the list icon for the queue. The three-dot menu has shuffle and repeat. See COVERS.md for release artwork sources.

Select YouTube to use the online player. Choose a song or paste a public YouTube Music or YouTube share URL, then press play in the visible YouTube player. Use a playlist URL with a list parameter for a full playlist. A watch URL with both a video and a list loads the individual video. Playback is subject to YouTube availability and embedding restrictions.

Minimise keeps the official video frame visible. Close stops playback. Queue, recent videos, favourites and settings are stored on this device. Search metadata expires after 29 days on load.

## Catalog search

1. Enable YouTube Data API v3 in Google Cloud. Restrict the key to that API. Server requests do not send a browser referrer.
2. In Cloudflare Pages settings for rashal-dev, save YOUTUBE_API_KEY as an encrypted secret separately for Production and Preview. Only allow trusted preview branches access to the secret. Redeploy both environments after changes.
3. Production uses CONTACT_DB and RATE_SALT. The music_limits table is already provisioned. For a new database run the SQL at the top of functions/api/music.js. Production limits cache misses to six per IP per minute. Without D1, preview limits are per isolate. Search results are cached for 15 minutes. Typing waits 950 ms and requires three characters. Submit shorter queries manually.
4. Verify /api/music?q=Malanga returns songs and select a result. Confirm playback time advances in the visible player and after minimising. A configured:false response means the deployment lacks the secret.

YouTube embeds use the [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Catalog queries use [search.list](https://developers.google.com/youtube/v3/docs/search/list).
