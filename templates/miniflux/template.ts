import { group, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "miniflux" });

const app = service("miniflux", {
  image: "miniflux/miniflux:2.3.6",
  template: { id: "miniflux", version },
  healthcheck: { path: "/healthcheck", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    RUN_MIGRATIONS: "1",
    CREATE_ADMIN: "1",
    ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "miniflux",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.3",
  name: "Miniflux",
  description: "A minimalist, fast RSS and Atom feed reader with a REST API and Fever and Google Reader sync for mobile apps, on PostgreSQL.",
  category: "productivity",
  icon: "miniflux",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "Your sign-in name for Miniflux. Letters, numbers, dots, dashes, underscores and @.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9._@-]+",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 6 characters. You sign in to Miniflux with it, and can change it there later.",
      minLength: 6,
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Miniflux", ["miniflux", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["miniflux", "rss", "rss reader", "feed reader", "atom", "news reader"],
  website: "https://miniflux.app",
  repository: "https://github.com/miniflux/v2",
  docs: "https://miniflux.app/docs/",
  author: "getployz",
  primaryKeyword: "miniflux docker",
  secondaryKeywords: [
    "self host miniflux",
    "miniflux docker compose",
    "self hosted rss reader",
    "minimalist rss reader",
    "feedly alternative",
    "google reader alternative",
  ],
  title: "Self-host Miniflux with Docker, a minimalist RSS reader",
  summary: "Run Miniflux on PostgreSQL on a server you rent: a fast, distraction-free RSS reader with a REST API and sync for mobile feed apps.",
  about:
    "Miniflux is a feed reader that does one thing and stays out of the way. Subscribe to RSS, Atom and JSON feeds, and it fetches new articles in the background, strips tracking pixels and tracking parameters from them, and shows them in a plain, fast list you read with the keyboard or on your phone. It can fetch the full article from the original page when a feed only carries a summary, and it saves articles to services such as Wallabag, Pinboard or Notion.\n\nMobile and desktop apps such as Reeder, NetNewsWire, ReadKit and FeedMe sync with it through its Fever and Google Reader APIs, and scripts use its REST API. This template runs Miniflux with PostgreSQL, which holds every feed, article and setting, so the miniflux service keeps nothing on disk.",
  replaces: [
    {
      name: "Feedly Pro",
      url: "https://feedly.com/i/pro",
      price: "$72 a year",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Miniflux itself uses well under 100 MB of memory, so it fits beside other apps on the same Server.",
  },
  firstSteps: [
    "Open your Miniflux address, shown on the miniflux service in the dashboard, once the deploy finishes.",
    "Sign in with the admin username and password you chose when you installed the template.",
    "Choose **Add feed** next to **Feeds** in the menu, paste a site or feed address and choose **Find a feed**. Miniflux finds the feed, subscribes, and lists its articles under **Unread** within a minute.",
    "To read on your phone, turn on **Settings** → **Integrations** → **Fever** or **Google Reader**, set a username and password there, and sign in to your feed app with your Miniflux address and those.",
  ],
  faqs: [
    {
      q: "Is self-hosted Miniflux free?",
      a: "Yes. Miniflux is open source under the Apache-2.0 license, with no paid features and no limit on feeds or users. Its author also runs a hosted service for a yearly fee; on your own server you pay only your hosting provider.",
    },
    {
      q: "How do I sign in the first time?",
      a: "With the admin username and password from the template's install form. Miniflux creates that account on its first start, and it's an admin, so it sees **Settings** → **Users**. Miniflux keeps its own accounts, so there's no Ployz login in front of it, and feed apps sign in with Miniflux credentials.",
    },
    {
      q: "Can strangers sign up to my Miniflux?",
      a: "No. Miniflux has no sign-up page. The admin adds people under **Settings** → **Users** → **Add user**, and each user sees only their own feeds.",
    },
    {
      q: "I forgot my password. How do I reset it?",
      a: "Miniflux sends no email, so there's no reset link. Another admin can set a new password for you under **Settings** → **Users**. If you're the only admin, set `ADMIN_USERNAME` on the miniflux service to a new name and `ADMIN_PASSWORD` to a new password, and deploy: Miniflux creates a second admin from them, and you can reset the first account from there. Once signed in, change your own password under **Settings** → **Authentication**.",
    },
    {
      q: "Which mobile and desktop apps work with Miniflux?",
      a: "Any app that speaks the Fever or Google Reader API, such as Reeder, NetNewsWire, ReadKit, FeedMe, Read You and FluentReader, plus apps written for Miniflux's own API, such as Flux News and Microflux. Turn on Fever or Google Reader under **Settings** → **Integrations**, give it a username and password, and point the app at your Miniflux address.",
    },
    {
      q: "How often does Miniflux check my feeds?",
      a: "About once an hour per feed, up to 100 feeds per run, in the background. **Refresh all feeds in the background** on the **Feeds** page starts a refresh of every feed. To check more often, set both `POLLING_FREQUENCY` and `SCHEDULER_ROUND_ROBIN_MIN_INTERVAL` (minutes) on the miniflux service, for example to `15`, and deploy; see Miniflux's [configuration](https://miniflux.app/docs/configuration.html).",
    },
    {
      q: "Can I import my feeds from Feedly, Inoreader or another reader?",
      a: "Yes. Export an OPML file from your old reader, then choose **Feeds** → **Import** in Miniflux and upload it. **Feeds** → **Export** downloads your subscriptions as OPML in the same way.",
    },
    {
      q: "Is there an API?",
      a: "Yes. Create a key under **Settings** → **API Keys** and send it as the `X-Auth-Token` header to `https://<your address>/v1/…`, for example `GET /v1/feeds` to list feeds. See the [API reference](https://miniflux.app/docs/api.html).",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the miniflux service in the dashboard and point its DNS at your server. `BASE_URL` follows the first domain on the service, so links Miniflux builds use it after you deploy.",
    },
    {
      q: "How do I back up Miniflux?",
      a: "Everything is in the PostgreSQL service. Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `miniflux-postgres-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). **Feeds** → **Export** also downloads your subscriptions as OPML.",
    },
  ],
  pairsWith: ["freshrss", "rsshub", "linkwarden", "n8n"],
  license: "Apache-2.0",
  verified: "2026-12-17",
};
