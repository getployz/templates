import { group, input, inputRef, redis, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const cache = redis("redis");

const app = service("rsshub", {
  image: "diygod/rsshub:chromium-bundled",
  template: { id: "rsshub", version },
  healthcheck: { command: 'curl -fsS -o /dev/null "http://127.0.0.1:1200/healthz?key=$ACCESS_KEY"', timeoutSeconds: 120 },
  public: { port: 1200 },
  env: {
    ACCESS_KEY: inputRef("ACCESS_KEY"),
    CACHE_TYPE: "redis",
    REDIS_URL: cache.env.REDIS_URL,
    DISALLOW_ROBOT: "true",
    DEBUG_INFO: "false",
  },
});

export default template({
  id: "rsshub",
  version,
  appVersion: "latest",
  name: "RSSHub",
  description: "Turn thousands of websites and social accounts into RSS feeds for your reader, with Redis caching and a bundled Chromium, locked with your access key.",
  category: "productivity",
  icon: "rsshub",
  inputs: [
    input.secret("ACCESS_KEY", {
      label: "Access key",
      hint: "At least 16 characters: letters, numbers, dashes (-) and underscores (_) only. Every feed address ends in ?key= and this key, so save it in your password manager.",
      minLength: 16,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [app, cache.service],
  volumes: cache.volumes,
  groups: [group("RSSHub", ["rsshub", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["rsshub", "rss", "rss generator", "feeds", "atom", "social media", "web scraping"],
  website: "https://docs.rsshub.app",
  repository: "https://github.com/DIYgod/RSSHub",
  docs: "https://docs.rsshub.app/deploy/",
  author: "getployz",
  primaryKeyword: "rsshub docker",
  secondaryKeywords: [
    "self host rsshub",
    "rsshub docker compose",
    "rss feed generator",
    "make rss feed from any website",
    "rss.app alternative",
    "rss bridge alternative",
  ],
  title: "Self-host RSSHub with Docker: RSS feeds for every site",
  summary: "Run RSSHub on a server you rent: RSS feeds for thousands of sites and social accounts that have none, cached in Redis and locked with your own key.",
  about:
    "RSSHub makes RSS feeds for sites that don't offer one. Its thousands of routes cover YouTube channels, GitHub releases, Reddit, Telegram channels, Bilibili, Hacker News, news sites, university notices and online shops, and each route turns a page into a feed address your reader polls like any other, such as `/github/issue/DIYgod/RSSHub/open` or `/telegram/channel/awesomeRSSHub`. Pages that only render in a browser are fetched with the Chromium built into the image.\n\nA public RSSHub is easy to overload, so this template locks yours with an access key you choose: every feed address ends in `?key=<your key>`, or in a per-feed `?code=` that doesn't reveal the key. RSSHub caches each feed in Redis for 5 minutes, so readers polling the same feed don't hit the source site again, and the rsshub service keeps nothing on disk.",
  replaces: [
    {
      name: "RSS.app Basic",
      url: "https://rss.app/pricing",
      price: "$8.32 a month billed yearly, for 15 feeds",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. RSSHub idles well under 200 MB; the routes that open Chromium use a few hundred MB more while they run.",
  },
  firstSteps: [
    "Open your RSSHub address, shown on the rsshub service in the dashboard, once the deploy finishes. RSSHub's welcome page loads; feeds need your access key.",
    "Pick a route from the [RSSHub route list](https://docs.rsshub.app/routes/popular), such as `/github/issue/DIYgod/RSSHub/open`, and open `https://<your address>/github/issue/DIYgod/RSSHub/open?key=<your access key>`. You should see the feed's XML.",
    "Paste that address into your feed reader, such as Miniflux, FreshRSS, Feedly or Reeder, and subscribe. New items show up as the source site publishes them.",
    "To share one feed without your key, use `?code=` with the MD5 of the route plus your key instead of `?key=`; see the FAQ below.",
  ],
  faqs: [
    {
      q: "Is self-hosted RSSHub free?",
      a: "Yes. RSSHub is open source under the AGPL-3.0 license, with no paid tier and no limit on feeds. You pay only your hosting provider.",
    },
    {
      q: "Who can use my RSSHub?",
      a: "Only someone with your access key. Every feed answers `403 Authentication failed. Access denied.` unless the address carries `?key=<your access key>` or a matching `?code=`. The welcome page, `robots.txt` and the logo load for anyone. Feed readers can't sign in to a Ployz login, so RSSHub's own key protects it instead, and it also asks search engines not to index it.",
    },
    {
      q: "Where do I find my access key?",
      a: "It's the key you typed at install; Ployz seals it, so the dashboard can't show it again. To pick a new one, set a new value for `ACCESS_KEY` on the rsshub service in the dashboard, with the same rules (16 or more letters, numbers, dashes or underscores), and deploy, then update the feed addresses in your reader.",
    },
    {
      q: "How do I share one feed without giving away my key?",
      a: "Use `?code=` instead of `?key=`. The code is the MD5 of the route path followed by your key, for example the MD5 of `/github/issue/DIYgod/RSSHub/open` and your key written together with nothing between them. Any MD5 tool makes it. That address opens only that feed, so the person can't use your RSSHub for anything else.",
    },
    {
      q: "How do I find the right route for a site?",
      a: "Search the [route list](https://docs.rsshub.app/routes/popular) by site name; each route shows its path and parameters, such as a user name or channel id. The RSSHub Radar browser extension finds the routes for the page you're on: set its RSSHub address to yours in its settings, and it builds the addresses for you. Add `?key=<your access key>` to them.",
    },
    {
      q: "Some routes say they need a cookie or API key. How do I add one?",
      a: "Routes for sites such as X (Twitter), Instagram, YouTube and GitHub need an account's cookie or token, listed on each route's page with the variable name, such as `GITHUB_ACCESS_TOKEN` or `YOUTUBE_KEY`. Add that variable to the rsshub service in the dashboard, tick **Sealed** so only your Server can read it, and deploy.",
    },
    {
      q: "Why does a feed show old items, or a route fail?",
      a: "RSSHub caches each feed for 5 minutes and the content of each item for an hour, so a reader polling every minute still sees updates no more than every 5 minutes. Sites change their pages often, and RSSHub fixes its routes almost daily, so a broken route is usually fixed upstream within days: open the rsshub service in the dashboard and deploy, and Ployz pulls the newest build. To cache for longer, set `CACHE_EXPIRE` (seconds) on the rsshub service and deploy.",
    },
    {
      q: "Does RSSHub need a browser for some sites?",
      a: "Some routes load the page in Chromium because the site only renders with JavaScript. This template runs RSSHub's `chromium-bundled` image, so those routes work without a separate browser service; Chromium starts only while such a route runs.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the rsshub service in the dashboard and point its DNS at your server, then use the new address in your feed reader.",
    },
    {
      q: "Do I need to back anything up?",
      a: "No. RSSHub keeps no data of its own: the Redis service holds only cached feeds, which RSSHub fetches again when they're gone. Your subscriptions live in your feed reader.",
    },
  ],
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 203,
    services: {
      rsshub: 172,
      redis: 31,
    },
    diskMb: 1,
  },
  pairsWith: ["miniflux", "freshrss", "changedetection", "n8n"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
};
