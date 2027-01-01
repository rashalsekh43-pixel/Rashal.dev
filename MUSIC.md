# Music on Cloudflare Pages

The dock and About artwork open Rashal FM. The collection starts on Naksha with playback paused. Tap a side cover or swipe to change tracks, use the center cover to play or pause, and open the list icon for the queue. The three-dot menu has shuffle and repeat. See COVERS.md for release artwork sources.

Select YouTube to use the online player. Choose a song or paste a public YouTube Music or YouTube share URL, then press play in the visible YouTube player. Use a playlist URL with a list parameter for a full playlist. A watch URL with both a video and a list loads the individual video. Playback is subject to YouTube availability and embedding restrictions.

Minimise keeps the official video frame visible. Close stops playback. Queue, recent videos, favourites and settings are stored on this device. Search metadata expires after 29 days on load.

## Catalog and playback

Search uses the unofficial InnerTube WEB_REMIX catalog. Google Data API search remains a fallback when YOUTUBE_API_KEY is configured on production. Never commit credentials. InnerTube response formats and availability can change without notice. The Cloudflare Pages build and Pages Functions may encounter different network restrictions.

Library → Lyrics requests the lyrics tab for the current song, when provided. Library → Radio lists up-next recommendations. Play radio replaces the queue starting with the selected seed and plays the first suggestion. Both use the first queued song when none is playing. Playback uses the visible YouTube IFrame API. The tested anonymous player requests provided no direct audio.

The existing CONTACT_DB music_limits table and RATE_SALT apply to uncached requests in production. Preview uses per-isolate counters. Search and station lists cache for 15 minutes. Lyrics responses use no-store.
