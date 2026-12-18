import { group, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "freshrss" });

const app = service("freshrss", {
  image: "freshrss/freshrss:1",
  template: { id: "freshrss", version },
  healthcheck: { command: ["cli/health.php"], timeoutSeconds: 180 },
  public: { port: 80 },
  env: {
    CRON_MIN: "1,31",
    FRESHRSS_DB_HOST: db.env.PGHOST,
    FRESHRSS_DB_USER: db.env.PGUSER,
    FRESHRSS_DB_PASSWORD: db.env.PGPASSWORD,
    FRESHRSS_DB_NAME: db.env.PGDATABASE,
    FRESHRSS_ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    FRESHRSS_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    FRESHRSS_INSTALL:
      "--api-enabled --db-type pgsql --db-host $FRESHRSS_DB_HOST --db-user $FRESHRSS_DB_USER --db-password $FRESHRSS_DB_PASSWORD --db-base $FRESHRSS_DB_NAME --default-user $FRESHRSS_ADMIN_USERNAME --language en",
    FRESHRSS_USER: "--user $FRESHRSS_ADMIN_USERNAME --password $FRESHRSS_ADMIN_PASSWORD --language en",
  },
});

export default template({
  id: "freshrss",
  version,
  requires: [],
  appVersion: "1",
  name: "FreshRSS",
  description: "A self-hosted RSS and Atom feed aggregator with multiple users, filters, extensions and sync for mobile apps, on PostgreSQL.",
  category: "productivity",
  icon: "freshrss",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "Your sign-in name for FreshRSS. 2 to 39 letters, numbers, dots, dashes, underscores and @, starting with a letter, number or underscore.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9_][A-Za-z0-9_.@-]{1,38}",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "7 to 72 characters: letters A to Z, numbers and symbols, with no spaces, backslashes, *, ? or [, and not starting with a dash. You can change it in FreshRSS later.",
      minLength: 7,
      maxLength: 72,
      pattern: "[!-)+,.->@-Z\\]-~][!-)+->@-Z\\]-~]*",
    }),
  ],
  services: [app, db.service],
  volumes: [volume("freshrss-data", [{ service: "freshrss", path: "/var/www/FreshRSS/data" }], { sizeGb: 1 }), ...db.volumes],
  groups: [group("FreshRSS", ["freshrss", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["freshrss", "rss", "rss reader", "feed reader", "feed aggregator", "atom", "news reader"],
  website: "https://freshrss.org",
  repository: "https://github.com/FreshRSS/FreshRSS",
  docs: "https://freshrss.github.io/FreshRSS/",
  author: "getployz",
  primaryKeyword: "freshrss docker",
  secondaryKeywords: [
    "self host freshrss",
    "freshrss docker compose",
    "self hosted rss reader",
    "rss aggregator",
    "feedly alternative",
    "google reader alternative",
  ],
  title: "Self-host FreshRSS with Docker, an RSS feed aggregator",
  summary: "Run FreshRSS on PostgreSQL on a server you rent: follow RSS and Atom feeds in one place, with several users, filters and sync for mobile feed apps.",
  about:
    "FreshRSS collects the RSS and Atom feeds you follow into one reader, refreshed in the background. Sort feeds into categories, read in a normal, list or reading view, star and label articles, and write search filters that mark or hide articles for you. It can follow sites with no feed by scraping them with XPath, takes a share bar to dozens of services, and grows with extensions.\n\nEach person gets their own account and feeds, and mobile and desktop apps such as Reeder, NetNewsWire, Readrops and FeedMe sync with it through its Google Reader and Fever APIs. This template runs FreshRSS with PostgreSQL for feeds and articles, and a small volume for its configuration, refreshing every feed twice an hour.",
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. FreshRSS needs a few hundred megabytes of memory, so it fits beside other apps on the same Server.",
  },
  firstSteps: [
    "Open your FreshRSS address, shown on the freshrss service in the dashboard, once the deploy finishes.",
    "Sign in with the admin username and password you chose when you installed the template. FreshRSS has already subscribed you to its own release feed, so the first articles are waiting.",
    "Choose **Subscription management** → **Add a feed**, paste a site or feed address into **Feed URL** and choose **Add**. FreshRSS fetches the feed at once, and its articles appear in **Main stream** when you go back to your feeds.",
    "To read on your phone, set an **API password** under the ⚙️ menu → **Profile**, then sign in to your feed app with your FreshRSS address, your username and that password.",
  ],
  faqs: [
    {
      q: "Is self-hosted FreshRSS free?",
      a: "Yes. FreshRSS is open source under the AGPL-3.0 license, community-run, with no paid edition and no limit on feeds or users. You pay only your hosting provider.",
    },
    {
      q: "How do I sign in the first time?",
      a: "With the admin username and password from the template's install form. FreshRSS creates that account on its first start and makes it the admin, so it sees **Administration** in the ⚙️ menu. FreshRSS keeps its own accounts, so there's no Ployz login in front of it, and feed apps sign in with FreshRSS credentials.",
    },
    {
      q: "Can strangers sign up to my FreshRSS?",
      a: "No. FreshRSS turns its registration form off once it has one account, and the admin is that account, so the sign-in page has no way to make one. The admin adds people under **Administration** → **Manage users**, or opens sign-up under **Administration** → **System configuration** → **Registration form**.",
    },
    {
      q: "I forgot my password. How do I reset it?",
      a: "FreshRSS sends no reset email, so there's no reset link. An admin sets a new password for anyone by choosing their name under **Administration** → **Manage users**, so make a second account an admin there (**Promote**) if you'd like a way back in, and keep your own password in a password manager. Once signed in, change your password under ⚙️ → **Profile**.",
    },
    {
      q: "Which mobile and desktop apps work with FreshRSS?",
      a: "Any app that speaks the Google Reader or Fever API, such as Reeder, NetNewsWire, Readrops, FeedMe, Read You, Fluent Reader and FocusReader. Set an **API password** under ⚙️ → **Profile**, then point the app at your FreshRSS address with your username and that password. The same page links to the API addresses and checks that they answer.",
    },
    {
      q: "How often does FreshRSS refresh my feeds?",
      a: "Twice an hour, at 1 and 31 minutes past, from a cron job in the freshrss service. Each feed also has its own minimum interval under its settings. To change the schedule, set `CRON_MIN` on the freshrss service to the minutes you want, such as `*/15`, and deploy.",
    },
    {
      q: "Can I import my feeds from Feedly, Inoreader or another reader?",
      a: "Yes. Export an OPML file from your old reader, then choose **Subscription management** → **Import / export** in FreshRSS and upload it. The same page exports your feeds as OPML and your starred articles as JSON.",
    },
    {
      q: "Can I follow a site that has no feed?",
      a: "Yes. When you add a feed, set **Type of feed source** to **HTML + XPath (Web scraping)** and tell FreshRSS, with XPath expressions, where each article's title, link and text are on the page. It then checks the page like any other feed.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the freshrss service in the dashboard and point its DNS at your server. FreshRSS builds its links from the address you visit, so the new domain works as soon as it's live.",
    },
    {
      q: "How do I back up FreshRSS?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up both volumes (`freshrss-postgres-data` for feeds and articles, and `freshrss-data` for configuration) to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore them together. **Subscription management** → **Import / export** also downloads your feeds as OPML.",
    },
  ],
  pairsWith: ["miniflux", "rsshub", "linkwarden", "n8n"],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
};
