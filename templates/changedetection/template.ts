import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const browser = service("browser", {
  image: "dgtlmoon/sockpuppetbrowser:0.0.5",
  healthcheck: { path: "/stats", port: 8080, timeoutSeconds: 120 },
  env: {
    LOG_LEVEL: "INFO",
  },
});

const app = service("changedetection", {
  image: "ghcr.io/dgtlmoon/changedetection.io:0.71",
  template: { id: "changedetection", version },
  healthcheck: { path: "/site.webmanifest", timeoutSeconds: 120 },
  public: {
    port: 5000,
    login: { open: ["/api/*", "/rss", "/rss/*", "/mcp/*", "/.well-known/*", "/oauth/token", "/oauth/register"] },
    appAuthOff:
      "changedetection.io has no accounts, only an optional shared password that is off until someone sets it in Settings. The template leaves it unset, so without the Ployz login anyone with the address could add watches and read your pages. The API, RSS feeds and MCP server stay open behind their own keys.",
  },
  env: {
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    USE_X_SETTINGS: "1",
    PLAYWRIGHT_DRIVER_URL: "ws://${{ browser.PLOYZ_PRIVATE_DOMAIN }}:3000",
    LOGGER_LEVEL: "INFO",
  },
});

export default template({
  id: "changedetection",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.71",
  name: "changedetection.io",
  description: "Watch web pages for changes, prices and restocks, and get alerts by email, Discord, ntfy or over 170 other services, with a real Chrome for JavaScript pages.",
  category: "productivity",
  icon: "changedetection",
  services: [app, browser],
  volumes: [volume("changedetection-data", [{ service: "changedetection", path: "/datastore" }])],
  groups: [group("changedetection.io", ["changedetection", "browser"])],
});

export const meta: TemplateMeta = {
  tags: ["changedetection", "website monitoring", "change detection", "price tracker", "restock alerts", "web scraping", "notifications"],
  website: "https://changedetection.io",
  repository: "https://github.com/dgtlmoon/changedetection.io",
  docs: "https://changedetection.io/tutorials",
  author: "getployz",
  primaryKeyword: "changedetection.io docker",
  secondaryKeywords: [
    "self host changedetection.io",
    "changedetection docker compose",
    "website change monitor",
    "web page change alerts",
    "price drop tracker self hosted",
    "visualping alternative",
  ],
  title: "Self-host changedetection.io: web page change and price alerts",
  summary: "Run changedetection.io on a server you rent: watch pages for changes, prices and restocks, with a real Chrome for JavaScript sites, behind your Ployz login.",
  about:
    "changedetection.io checks web pages on a schedule and tells you when they change: a new job posting, a price drop, a product back in stock, an edited policy or a new release. You can watch a whole page or only the part you care about, picked with a CSS or XPath filter or the visual selector, ignore text that changes every time, and trigger only on words appearing or disappearing. Each change is kept with a side-by-side diff and a screenshot, and alerts go out through Apprise to email, Discord, Slack, Telegram, ntfy, Matrix, webhooks and over 170 other services.\n\nThis template runs changedetection.io next to Sockpuppetbrowser, its maker's headless Chrome service, so pages that only render with JavaScript, browser steps such as logging in or clicking, and screenshots work out of the box. Watches, history and settings are kept on a volume. The web app sits behind your Ployz login, while its API, RSS feeds and MCP server stay reachable with their own keys.",
  replaces: [
    {
      name: "Visualping Personal 5K",
      url: "https://visualping.io/pricing",
      price: "$35 a month, for 20 pages",
    },
    {
      name: "changedetection.io hosted",
      url: "https://changedetection.io",
      price: "$8.99 a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Each page checked in Chrome uses a few hundred MB while it loads; plain watches use almost nothing.",
  },
  firstSteps: [
    "Open your changedetection.io address, shown on the changedetection service in the dashboard, once the deploy finishes, and choose **Continue with Ployz**.",
    "Paste the address of a page you want to watch into the **Web page** box at the top, such as a product or a changelog page, and choose **Add**. changedetection.io checks it straight away and lists it with its last check time; it also starts with two example watches you can delete.",
    "For a page that builds its content with JavaScript, choose **Edit** on the watch, pick **Using a Chrome browser** on the **Request** tab, and **Save**; the **Visual Filter Selector** tab then lets you pick the part of the page to watch.",
    "Open **Notifications** (the bell in the left menu), add a notification URL such as `ntfys://ntfy.sh/<topic>` or `discord://<webhook id>/<token>` under **Notification URL List**, choose **Send test notification**, then **Save**. Every watch then alerts you there when its page changes.",
  ],
  faqs: [
    {
      q: "Is self-hosted changedetection.io free?",
      a: "Yes. changedetection.io is open source under the Apache-2.0 license, with no limit on watches. Its maker also sells a hosted version; on your own server you pay only your hosting provider.",
    },
    {
      q: "How do I sign in?",
      a: "With **Continue with Ployz**. changedetection.io has no user accounts, only an optional shared password, so the template keeps it unset and puts your Ployz login in front of the app instead. You don't need to set a password under **Settings**; if you do, you sign in twice.",
    },
    {
      q: "How do I get alerts?",
      a: "Under **Notifications** (the bell in the left menu), add one or more Apprise URLs, such as `mailtos://user:password@smtp.example.com?to=you@example.com` for email, `discord://…`, `tgram://…` or `ntfy://…`, choose **Send test notification**, and **Save**. Each watch uses these unless you give it its own under **Edit** → **Notifications**. changedetection.io sends no email until you add a mail URL.",
    },
    {
      q: "Which pages need the Chrome browser?",
      a: "Pages that load their content with JavaScript, such as many shops and single-page apps, show up empty with the default plain fetch. Pick **Using a Chrome browser** on the watch's **Request** tab, or for every new watch under **Settings** → **Fetching**. Chrome also takes the screenshots, runs **Browser Steps** (logging in, clicking, typing) and powers the **Visual Filter Selector**. It runs in the browser service and opens a fresh profile for each check.",
    },
    {
      q: "Can I track prices and restocks?",
      a: "Yes. When you add a product page, pick **Re-stock & Price detection** instead of **Webpage Text/HTML, JSON and PDF changes**. changedetection.io reads the price and stock state from the page and can alert you when it's back in stock or the price crosses a limit you set.",
    },
    {
      q: "Can my feed reader or scripts reach it behind the Ployz login?",
      a: "Yes. The RSS feeds (`/rss`), the REST API (`/api/v1/…`) and the MCP server (`/mcp/v1`) skip the Ployz login and use changedetection.io's own keys instead. The orange RSS button above the watch list links to the feed of every watch, with its token: `https://<your address>/rss?token=<RSS token>`. Copy the API key from **Settings** → **API** and send it as the `x-api-key` header, such as `GET /api/v1/watch` to list watches. Keep the key check on that tab switched on: with it off, anyone on the internet can use the API.",
    },
    {
      q: "Can I connect an AI assistant to it?",
      a: "Yes. changedetection.io has an MCP server at `https://<your address>/mcp/v1`. It's off until you turn it on under **Settings** → **AI / LLM / MCP**; create a named access token with read or write permission there, and give your assistant the address and the token. Assistants that can only connect by signing in (OAuth) need an app password set under **Settings** → **General** first, which adds changedetection.io's own sign-in behind the Ployz one. The **AI / LLM / MCP** tab also adds an AI provider key for change summaries.",
    },
    {
      q: "Can it watch sites on my private network?",
      a: "Not by default: changedetection.io refuses private and local addresses so a watch can't probe your network. To allow some, add `ALLOW_IANA_PRIVATE_HOSTS` to the changedetection service with the hosts or subnets, comma-separated, and deploy.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the changedetection service in the dashboard and point its DNS at your server. `BASE_URL` follows the first domain on the service, so links in your alerts use it after you deploy.",
    },
    {
      q: "How do I back it up?",
      a: "Watches, settings and the history of every page are files on the `changedetection-data` volume. Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs it up hourly when it changes: see [Back up volumes](/docs/services/backups). **Settings** → **Backups** also downloads a zip of everything, and **Import** brings watches in from a list of URLs.",
    },
  ],
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 302,
    services: {
      changedetection: 73,
      browser: 229,
    },
    diskMb: 1,
  },
  pairsWith: ["ntfy", "rsshub", "n8n", "miniflux"],
  license: "Apache-2.0",
  verified: "2026-12-18",
};
