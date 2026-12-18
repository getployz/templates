# changedetection.io

changedetection.io watches web pages and tells you when they change: a price drop, a restock, a new job posting or an edited page. It keeps a diff and a screenshot of every change and sends alerts through Apprise to email, Discord, Slack, Telegram, ntfy, webhooks and over 170 other services. This template self-hosts it with a headless Chrome for JavaScript pages, behind your Ployz login.

## What gets deployed

- **changedetection** (`ghcr.io/dgtlmoon/changedetection.io:0.71`) on port `5000`, public, behind the Ployz login. Its health check loads the app's `/site.webmanifest`.
  - `BASE_URL` is your https address, so links in alerts point at it.
  - `USE_X_SETTINGS` makes it read the visitor's address and https from Ployz's proxy.
  - `PLAYWRIGHT_DRIVER_URL` points at the browser service.
- **browser** (`dgtlmoon/sockpuppetbrowser:0.0.5`), private, the Chrome service from changedetection.io's maker. It starts a fresh Chrome for each check that uses **Using a Chrome browser**, and its `/stats` page on port `8080` is its health check.
- **changedetection-data** volume (5 GB) at `/datastore` for watches, settings, snapshots and screenshots.

## Sign-in

changedetection.io has no user accounts, only an optional shared password that's off until you set it. The template leaves it off and puts the Ployz login in front of the app: open the address and choose **Continue with Ployz**. You don't need to set a password under **Settings**.

These paths skip the Ployz login and use changedetection.io's own keys, so feed readers, scripts and AI assistants can reach them:

- `/rss` and `/rss/…`: RSS feeds, with the token the orange RSS button above the watch list carries as `?token=`.
- `/api/…`: the REST API, with the API key from **Settings** → **API** as the `x-api-key` header. Keep the key check on that tab switched on: with it off, anyone can use the API.
- `/mcp/…`: the MCP server for AI assistants, with a named token from **Settings** → **AI / LLM / MCP**, where you turn the MCP server on first.
- `/.well-known/…`, `/oauth/token` and `/oauth/register`: the MCP server's OAuth sign-in, for assistants that can only sign in that way. changedetection.io offers it only once an app password is set under **Settings** → **General**, which adds its own sign-in behind the Ployz one; until then these answer 404.

## First watch

1. Open your address from the changedetection service in the Ployz dashboard and choose **Continue with Ployz**.
2. Paste a page address into the **Web page** box at the top and choose **Add**.
3. For a JavaScript page, choose **Edit**, pick **Using a Chrome browser** on the **Request** tab, and **Save**.
4. Open **Notifications** (the bell in the left menu), add a notification URL, choose **Send test notification**, then **Save**.

## Email

changedetection.io sends no mail of its own. Alerts go only where you point them: add a `mailtos://` URL under **Notifications** for email.

## Links

- [changedetection.io tutorials](https://changedetection.io/tutorials)
- [Notification URLs (Apprise)](https://github.com/caronc/apprise/wiki)
- [changedetection.io on GitHub](https://github.com/dgtlmoon/changedetection.io)
- [Sockpuppetbrowser](https://github.com/dgtlmoon/sockpuppetbrowser)
