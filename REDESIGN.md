# Rashal Sekh portfolio

This working tree started from rashalsekh43-pixel/Rashal.dev at 603422e. Cloudflare production is configured for dist with CONTACT_DB, RATE_SALT and STATICFORMS_ACCESS_KEY. The new frontend uses browser APIs and local Manrope and Caveat fonts under the SIL Open Font License.

## Run and publish

Use Node 24. Run `npm start` from the repository root and open http://127.0.0.1:4173. The loopback preview uses the Pages request handlers and an in-memory SQLite counter. Set environment variables before starting the server if testing real email. Never put credentials in a served directory. The original Express entry point had missing route imports and is unused by this preview or Cloudflare.

Run `npm run build` to recreate dist. It copies approved public resources into a fresh static directory, retaining root audio and image URLs for compatibility. Functions stay at the project root. For the existing Cloudflare Pages project use the repository root, build command `npm run build`, and output directory `dist`. Keep the existing Pages project, branch, redirects and custom domains. Alternatively, from the extracted build archive root, use Wrangler Pages deploy with dist as the directory and rashal-dev as the project. Use a preview branch first. A static-only upload omits the two Functions. No paid package is needed.

### Contact and résumé requests

1. Set up a Cloudflare D1 database and apply contact.sql once. Bind it to Pages as **CONTACT_DB**. Repeat for preview with a separate database. The Function caps attempts at four per ten-minute window per salted network identifier. Each request cleans up expired counters. There is no letter database.
2. In Static Forms verify that the destination mailbox is RashalWeb@outlook.com. Rotate the old client-visible key. Store the new key as the encrypted Pages secret **STATICFORMS_ACCESS_KEY**. The provider routes mail using the key, never a visitor-selected destination.
3. Set **RATE_SALT** to a long, independently generated random secret. Keep it encrypted. Missing required bindings fail closed.
4. Optional but recommended for production, enable Turnstile for the exact site hostnames. Set **TURNSTILE_SITE_KEY** and encrypted **TURNSTILE_SECRET** together. Leave both unset for a honeypot, origin check, input validation and D1 limits alone.
5. **YOUTUBE_API_KEY** is optional for the original online search. Keep it encrypted and restrict its quota as described in MUSIC.md. The 12 local tracks work without it.
6. Redeploy after changing bindings. Verify the mailbox with an authorised test letter and a résumé request. Check provider logs and spam filtering. An accepted provider response confirms submission, not inbox receipt. No résumé is served. The owner decides how to reply.

## Testing

Run `npm test` for the music and contact handlers on Node 24. The contact suite uses SQLite and stubs the provider and Turnstile. The browser suites use playwright-core and a local server on port 4173. Set CHROME_PATH to the Chromium executable if Chrome is not installed. Run `node tests/portfolio.cjs` and `node tests/touch.cjs`. SHOTS optionally selects an existing output directory. The browser tests simulate contact API acceptance and failure. No messages are sent.

Desktop and mobile screenshots use Chromium emulation. Physical Android/iOS hardware, Lighthouse, real Turnstile, live YouTube playback, APK installation, downstream external sites and inbox delivery are unverified.

## Source and content

- index.html and style.css define the responsive layout, SVG portrait mask, paper, folds, seal, postbox, project windows and dock.
- script.js retains the original project data and local playback engine. desktop.js handles the dock, music controls, deep links, window interactions, keyboard navigation, clock and swipes. music.js and functions/api/music.js retain the original online player and search.
- board.js contains the gallery manifest and board controls. See PHOTOS.md.
- letter.js manages validation, animation and retry. functions/api/contact.js handles delivery.
- The folders are Brewtake, Influead, Moneta, Cloudlet and Receipt Studio. Brewtake uses an original title cover and contact shortcut pending a verified screenshot and links. Influead uses a title cover to avoid photos from the earlier site. Cloudlet links to the official APK download page.
- The default dock stays on the hero. The footer returns to it. Optional interface sounds are omitted. The Polaroid uses a cover carousel and a playback indicator rather than audio frequency analysis. Local playback continues across sections. The original online embed stops on closing its dialog.
