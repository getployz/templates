# Browserless

Browserless runs headless Chromium as a service. Your Puppeteer and Playwright scripts connect to it over a secure WebSocket instead of launching Chrome themselves, and its REST APIs take screenshots, make PDFs and return rendered HTML in one request.

## What gets deployed

- **browserless** (`ghcr.io/browserless/chromium`), public on port `3000`. It keeps nothing on disk: each session starts with an empty browser profile and is thrown away when it ends.

It runs up to 5 browsers at once (`CONCURRENT`), queues 10 more (`QUEUED`) and ends a session after 60 seconds (`TIMEOUT`, in milliseconds). Change them on the service in the dashboard and deploy.

## Your API token

You choose the API token at install: at least 24 characters, using letters, numbers, `-` and `_`. Save it in your password manager, because Ployz seals it and the dashboard can't show it again. The browser WebSocket and the REST APIs need it, as `?token=<token>` or an `Authorization: Bearer <token>` header; without it they answer 401. To change it, set a new `TOKEN` on the browserless service and deploy.

Browserless checks the token itself, so there's no Ployz login in front of it.

## First run

1. Copy the address shown on the browserless service. Opening it in a browser shows a 404 page, because Browserless is an API.
2. Read the API at `https://<your address>/docs/`, or try a script at `https://<your address>/debugger/?token=<your token>`.
3. Take a screenshot:

   ```bash
   curl -X POST "https://<your address>/screenshot?token=<your token>" \
     -H "Content-Type: application/json" \
     -d '{"url": "https://example.com"}' -o example.png
   ```

## Connecting Puppeteer and Playwright

```js
import puppeteer from "puppeteer-core";

const browser = await puppeteer.connect({
  browserWSEndpoint: "wss://<your address>?token=<your token>",
});
const page = await browser.newPage();
await page.goto("https://example.com");
await page.screenshot({ path: "example.png" });
await browser.close();
```

```js
import { chromium } from "playwright-core";

const browser = await chromium.connectOverCDP("wss://<your address>?token=<your token>");
```

Playwright's own protocol works too, at `wss://<your address>/chromium/playwright?token=<your token>` with `chromium.connect()`, for the Playwright versions this release supports (1.61 to 1.65).

## License

Browserless is source-available under the Server Side Public License (SSPL-1.0) or Browserless's commercial license. Browserless offers the free image for open-source projects, prototyping and evaluation; closed-source commercial sites, apps and CI need Browserless's commercial license.

## Links

- [Browserless documentation](https://docs.browserless.io/)
- [Docker configuration reference](https://docs.browserless.io/enterprise/docker/config)
- [Source on GitHub](https://github.com/browserless/browserless)
