# Music on Cloudflare Pages

The dock and About artwork open Rashal FM. The collection starts on Naksha with playback paused. Tap a side cover or swipe to change tracks, use the center cover to play or pause, and open the list icon for the queue. The three-dot menu has shuffle and repeat. See COVERS.md for release artwork sources.

YouTube is a search and discovery source. Audio-only playback uses a matching My collection file or a listener-selected local audio file. Local file associations last for this page session, are never uploaded and disappear on reload. No YouTube stream is extracted. Next and previous skip tracks without audio.

## Catalog and playback

Search uses the unofficial InnerTube WEB_REMIX catalog. Google Data API search remains a fallback when YOUTUBE_API_KEY is configured on production. Never commit credentials. InnerTube response formats and availability can change without notice. The Cloudflare Pages build and Pages Functions may encounter different network restrictions.

Library → Lyrics requests the lyrics tab for the current song, when provided. Library → Radio lists up-next recommendations. Play radio replaces the queue starting with the selected seed and plays the first suggestion. Both use the first queued song when none is playing. Audio plays through a native browser audio element.

The existing CONTACT_DB music_limits table and RATE_SALT apply to uncached requests in production. Preview uses per-isolate counters. Search and station lists cache for 15 minutes. Lyrics responses use no-store.

## Online audio

The Online tab requests /api/music with streams=1. Audius results show the uploader, service and duration. The browser plays the public Audius track endpoint directly. Only streamable, ungated results matching the query are listed. Search, artwork and playback depend on provider availability. No audio files are cached by the Pages Function. A track on Audius can be a cover, remix or different recording. YouTube catalog entries remain separate and use matching local audio or a visitor-selected file.

## Android player

The Surlo repository branch rashal-fm-android builds a separate dev.surlo.rashalfm debug app. Its WebView loads this site and exposes a main-frame-only message channel restricted to the production origin. The Surlo tab appears after the Media3 controller connects. Queries go to the Android catalog first, with normal site search as fallback. Local files and Audius use the web player. Other YouTube video IDs are passed to the installed app’s MusicService. Availability depends on the service and the recording. No Android code runs in ordinary browsers.

Native commands are play, pause, resume, stop, volume, repeat and seek. New tracks selected with previous and next come from the UI queue. Surlo can supply further recommendations when a song ends. Android notification controls and web player state are synchronised while the activity is visible.
