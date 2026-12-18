import { readFileSync } from "node:fs";
import { config, group, hex, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "1.44.1";
const filesDir = "/etc/waline";
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "waline" });

/**
 * Waline creates no tables on PostgreSQL, so `schema.js` applies upstream's schema, made idempotent, before every
 * deploy. `start.js` runs the image's own server with SQL logging off: Waline logs every query at INFO, password hashes,
 * 2FA secrets and email verification codes included.
 */
const app = service("waline", {
  image: `lizheming/waline:${VERSION}`,
  template: { id: "waline", version },
  preDeployCommand: ["node", `${filesDir}/schema.js`],
  startCommand: ["node", `${filesDir}/start.js`],
  healthcheck: { path: "/api/comment/rss", port: 8360, timeoutSeconds: 120 },
  public: { port: 8360 },
  env: {
    PG_HOST: db.env.PGHOST,
    PG_PORT: db.env.PGPORT,
    PG_DB: db.env.PGDATABASE,
    PG_USER: db.env.PGUSER,
    PG_PASSWORD: db.env.PGPASSWORD,
    JWT_TOKEN: hex(32),
    SERVER_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TZ: "UTC",
  },
});

export default template({
  id: "waline",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Waline",
  description: "A comment system for static sites and blogs, with replies, reactions, page views and a moderation dashboard, on PostgreSQL.",
  category: "cms",
  icon: "waline",
  services: [app, db.service],
  volumes: db.volumes,
  configs: [
    config(
      "files",
      [
        { name: "schema.sql", content: file("schema.sql") },
        { name: "schema.js", content: file("schema.js") },
        { name: "start.js", content: file("start.js") },
      ],
      [{ service: "waline", path: filesDir }],
    ),
  ],
  groups: [group("Waline", ["waline", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["waline", "comments", "comment system", "blog comments", "static site", "disqus alternative", "postgres"],
  website: "https://waline.js.org/en/",
  repository: "https://github.com/walinejs/waline",
  docs: "https://waline.js.org/en/guide/get-started/",
  author: "getployz",
  primaryKeyword: "waline self hosted",
  secondaryKeywords: [
    "waline docker",
    "self hosted comment system",
    "comments for static site",
    "hugo comments self hosted",
    "disqus alternative self hosted",
  ],
  title: "Self-host Waline, a comment system for static sites",
  summary: "Run Waline with PostgreSQL on a server you rent: add comments, reactions and page views to any blog or static site with one script tag.",
  about:
    "Waline adds comments to a site that has no backend of its own, such as a Hugo, Hexo, Jekyll, Astro or VitePress blog. You paste a small script into your pages, pointed at your Waline address, and every page gets a comment box with Markdown, emoji, image paste, replies and reactions. Visitors can comment as guests with a name and email, or sign up for an account, and Waline can also count page views.\n\nAs the owner you moderate from Waline's own dashboard: approve, mark as spam, pin, edit or delete comments, and manage users. Email, Telegram and other notifications, comment review, word filters and captchas are all switched on with variables. This template runs the Waline server on PostgreSQL, so the app itself keeps nothing on disk.",
  replaces: [
    {
      name: "Disqus Plus",
      url: "https://disqus.com/pricing/",
      price: "$18 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Waline and PostgreSQL use about 230 MB of memory at rest, so it fits beside your other apps.",
  },
  firstSteps: [
    "Open your Waline address, shown on the waline service in the dashboard, once the deploy finishes, and add `/ui` to it to reach Waline's dashboard.",
    "Choose **Register**, then enter a nickname, your email and a password. The first account becomes the administrator, so do this right after the deploy, then sign in.",
    "Add the comment box to your site: load `https://unpkg.com/@waline/client@v3/dist/waline.css` and call `init({ el: '#waline', serverURL: 'https://<your Waline address>' })` from `https://unpkg.com/@waline/client@v3/dist/waline.js` in a `<script type=\"module\">` on a page with a `<div id=\"waline\">`.",
    "Leave a comment on one of your pages, then open **Comment** in Waline's dashboard to approve it, make it sticky, edit or delete it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Waline free?",
      a: "Yes. Waline is open source under the GPLv2, with no paid edition and no limit on sites, pages or comments, so you pay only for the server.",
    },
    {
      q: "Which static site generators does Waline work with?",
      a: "Any of them. The comment box is a script you load in a page, so it works with Hugo, Hexo, Jekyll, Astro, VitePress, VuePress, Docusaurus, Eleventy or plain HTML. Several themes have Waline built in and only need your Waline address as the server URL.",
    },
    {
      q: "Who can sign in to my Waline dashboard?",
      a: "The first account registered at `/ui` is the administrator. Anyone can register after that, but later accounts are plain commenters who can only edit their own profile; the administrator can make one an admin with **Set Admin** under **User**. Waline keeps its own accounts, so there's no Ployz login in front of it, which also keeps the comment API open to your readers.",
    },
    {
      q: "How do I stop other sites from using my Waline?",
      a: "Add a variable `SECURE_DOMAINS` to the waline service with your site's domains and your Waline address, separated by commas, such as `example.com,www.example.com,waline.example.com`, and deploy. Waline then refuses requests from pages on any other domain. Leave out the Waline address and its own dashboard at `/ui` is refused too.",
    },
    {
      q: "How do I get notified of new comments?",
      a: "Add SMTP variables to the waline service: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, plus `AUTHOR_EMAIL` for your own address, `SITE_NAME` and `SITE_URL` for the links in the mail. Waline then emails you on new comments and emails commenters when someone replies. Telegram, Discord and other channels have their own variables in [Waline's notification docs](https://waline.js.org/en/guide/features/notification.html).",
    },
    {
      q: "How do I keep out spam?",
      a: "Add `COMMENT_AUDIT=true` to hold every new comment until you approve it in the dashboard, `FORBIDDEN_WORDS` for a word filter, or a Turnstile or reCAPTCHA key. Waline also limits how fast one address can post. It checks new comments with Akismet through a key Waline shares between installs, which sends each comment to Akismet: set `AKISMET_KEY` to your own key, or to `false` to turn the check off.",
    },
    {
      q: "I forgot my Waline password. How do I get back in?",
      a: "With SMTP variables set, **Forgot password** on the sign-in page emails you a reset link. Without SMTP, Waline sends no email, so keep the administrator password in a password manager.",
    },
    {
      q: "Where are my comments stored?",
      a: "Comments, page view counters and accounts are all in the PostgreSQL service, on the `waline-postgres-data` volume, so the waline service keeps nothing on disk. Back it up by adding your own S3 bucket in **Organization** → **Backups**: see [Back up volumes](/docs/services/backups). Waline's dashboard can also export every comment under **Migration**.",
    },
    {
      q: "Can I move my comments from Disqus or another system?",
      a: "Yes. In Waline's dashboard, open **Migration**, open the menu beside **Import** and choose **Import from Disqus**, or Twikoo, Valine, Typecho, Artalk, Commento or WordPress, then pick your export file. An import replaces the comments already there, and Waline downloads a backup of them first.",
    },
  ],
  pairsWith: ["ghost", "umami", "plausible"],
  license: "GPL-2.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 232,
    services: {
      waline: 194,
      postgres: 38,
    },
    diskMb: 13,
  },
};
