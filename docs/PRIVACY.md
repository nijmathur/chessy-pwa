# Privacy Promise

**Short version: Chessy is a static app that runs entirely on your device.
We collect nothing. There is nothing to leak.**

## What Chessy collects

**Nothing.** No accounts, no sign-ups, no e-mail, no analytics, no
advertising, no cookies, no tracking pixels, no fingerprinting, no
telemetry, no crash reports sent anywhere.

## Where your data lives

- Your games, progress, settings and downloaded analysis packs are stored
  **only on your device** (browser storage: IndexedDB / Cache API).
- Nothing ever leaves your device. There is no server to send it to.
- Clearing your browser data or uninstalling the app deletes everything;
  you can also export your progress to a file and import it on another
  device yourself.

## What the app downloads

The app is served as static files from Cloudflare's CDN. Like any web
page, your browser's requests are visible to Cloudflare as technical
connection data (IP address, user agent) for delivery and abuse
protection — this is inherent to hosting any website, is governed by
Cloudflare's own policies, and is not combined with anything Chessy
knows about you, because Chessy knows nothing about you.

Optional content packs (e.g. the Stockfish analysis engine) are plain
static files downloaded over the same channel. They contain no code that
reports back, and no personal data of any kind is attached to them.

## Children

Because Chessy collects no personal information from anyone, it does not
collect personal information from children. No parental-consent
mechanics are needed because there is nothing to consent to. The app
contains no chat, no user-generated content sharing, and no social
features.

## Contact

There is no database to email and no account to delete — that is the
point. If you have a question about this policy, open an issue in the
public repository.
