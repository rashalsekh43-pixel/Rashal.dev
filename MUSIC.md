# Music on Cloudflare Pages

The dock and About artwork open Rashal FM. The collection starts on Naksha with playback paused. Tap a side cover or swipe to change tracks, use the center cover to play or pause, and open the list icon for the queue. The three-dot menu has shuffle and repeat. See COVERS.md for release artwork sources.

Select YouTube to use the online player. Choose a song or paste a public YouTube Music or YouTube share URL, then press play in the visible YouTube player. Use a playlist URL with a list parameter for a full playlist. A watch URL with both a video and a list loads the individual video. Playback is subject to YouTube availability and embedding restrictions.

The starting queue, link playback and My collection need no credentials. Online playback stops when the panel closes. Minimise keeps local audio running. Changes to the queue last until the page reloads. A video selection loads the following queued videos into the YouTube player. Select again after editing the queue to refresh that list.

## Optional catalog search

1. Enable YouTube Data API v3 in Google Cloud. Restrict a server API key to that API and set a quota appropriate for public searches.
2. In Cloudflare Pages settings for rashal-dev, add YOUTUBE_API_KEY as an encrypted secret for the desired deployment environment. Redeploy with the repository root as the Pages project root.
3. Search for a song in the YouTube tab. Results are limited to embeddable music videos. Typing filters all 12 local tracks. Without the secret, submitting also matches the starting queue and offers a YouTube Music search link for more results.

The public GET /api/music endpoint uses the project's search quota. Configure Cloudflare rate limiting for this path before enabling public search. For local Pages development keep the key in .dev.vars outside the served directory or use Wrangler secrets. Never include credentials in frontend files.

YouTube embeds use the [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Catalog queries use [search.list](https://developers.google.com/youtube/v3/docs/search/list).
