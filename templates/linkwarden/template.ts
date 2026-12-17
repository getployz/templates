import { group, meilisearch, postgres, seaweedfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "linkwarden" });
const search = meilisearch("meilisearch");
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "linkwarden" });

const app = service("linkwarden", {
  image: "ghcr.io/linkwarden/linkwarden:v2.17.0",
  template: { id: "linkwarden", version },
  healthcheck: { path: "/api/v1/logins", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    NEXTAUTH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/api/v1/auth",
    NEXTAUTH_SECRET: secret(48),
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATABASE_URL: db.env.DATABASE_URL,
    MEILI_HOST: search.env.MEILI_URL,
    MEILI_MASTER_KEY: search.env.MEILI_MASTER_KEY,
    SPACES_ENDPOINT: s3.env.S3_ENDPOINT,
    SPACES_REGION: s3.env.S3_REGION,
    SPACES_KEY: s3.env.S3_ACCESS_KEY_ID,
    SPACES_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
    SPACES_BUCKET_NAME: "linkwarden",
    SPACES_FORCE_PATH_STYLE: "true",
  },
});

export default template({
  id: "linkwarden",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.17",
  name: "Linkwarden",
  description: "A collaborative bookmark manager that saves a screenshot, PDF and readable copy of every link, on PostgreSQL, Meilisearch and S3 storage.",
  category: "productivity",
  icon: "linkwarden",
  services: [app, db.service, search.service, s3.service],
  volumes: [...db.volumes, ...search.volumes, ...s3.volumes],
  groups: [group("Linkwarden", ["linkwarden", "postgres", "meilisearch", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["linkwarden", "bookmarks", "bookmark manager", "web archive", "read later", "link preservation"],
  website: "https://linkwarden.app",
  repository: "https://github.com/linkwarden/linkwarden",
  docs: "https://docs.linkwarden.app",
  author: "getployz",
  primaryKeyword: "linkwarden docker",
  secondaryKeywords: [
    "self host linkwarden",
    "linkwarden docker compose",
    "linkwarden self hosted",
    "self hosted bookmark manager",
    "pocket alternative",
    "raindrop alternative",
  ],
  title: "Self-host Linkwarden with Docker, a bookmark manager that archives every page",
  summary: "Run Linkwarden with PostgreSQL, Meilisearch and S3 storage on a server you rent: save links, and keep a screenshot, PDF and readable copy of each page.",
  about:
    "Linkwarden keeps the links you save from disappearing. Each time you add one, it opens the page in a headless browser and keeps a full-page screenshot, a PDF, a single-file HTML copy and a clean reader view, so the page is still there when the original site changes or goes offline. Links go into collections and tags you can share with other people on your instance, with full-text search across what you saved.\n\nBrowser extensions and mobile apps save links from wherever you read. This template runs Linkwarden with PostgreSQL for links and users, Meilisearch for search, and every archive in an S3 bucket on SeaweedFS, so the app service keeps nothing on disk.",
  replaces: [
    {
      name: "Raindrop.io Pro",
      url: "https://raindrop.io/pro/buy",
      price: "$28 a year",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Linkwarden's headless browser needs about 1 GB of memory while it archives, and each saved link adds a few megabytes of archives.",
  },
  firstSteps: [
    "Open your Linkwarden address, shown on the linkwarden service in the dashboard, once the deploy finishes.",
    "Choose **Sign Up** and make your account. The first account becomes the server admin, so do this right after the deploy. Then sign in with it.",
    "Choose **New Link**, paste an address and choose **Create Link**. Within a minute Linkwarden saves a screenshot, a PDF, a readable copy and a full HTML copy of the page, and the icons on the link's card open each one.",
    "Close public sign-up if only you, and the people you add under **Server Administration** → **User Administration**, should have accounts: set `NEXT_PUBLIC_DISABLE_REGISTRATION` to `true` on the linkwarden service and deploy.",
    "Install the Linkwarden browser extension or mobile app and sign in with your address, or create a token under **Settings** → **Access Tokens** for scripts and shortcuts.",
  ],
  faqs: [
    {
      q: "Is self-hosted Linkwarden free?",
      a: "Yes. Linkwarden is open source under the AGPL-3.0 license, and the self-hosted version has every feature with no limit on links or users. Linkwarden also sells a hosted Cloud plan; on your own server you pay only your hosting provider.",
    },
    {
      q: "Who becomes the Linkwarden admin?",
      a: "The first account made with **Sign Up**. It becomes the server admin and sees **Server Administration** in the menu under your name, where you add and remove users. Linkwarden keeps its own accounts, so there's no Ployz login in front of it, and the people you share collections with sign in to Linkwarden without a Ployz account.",
    },
    {
      q: "Can strangers sign up to my Linkwarden?",
      a: "Yes, until you close sign-up. Set `NEXT_PUBLIC_DISABLE_REGISTRATION` to `true` on the linkwarden service and deploy: the **Sign Up** link goes away, and only the admin adds users, with **+** under **Server Administration** → **User Administration**. Links and collections stay private to their owner unless they share a collection or make it public.",
    },
    {
      q: "What does Linkwarden save for each link?",
      a: "A full-page screenshot, a PDF, a readable copy (the article text without the site around it) and a single-file HTML copy, made by a headless browser in the linkwarden service. Open a link and use the menu at the top to switch between them, or download one. You can change which copies are made under **Settings** → **Preference**.",
    },
    {
      q: "Where are my links and archives stored?",
      a: "Links, collections, tags and users are in the PostgreSQL service, and Meilisearch keeps the search index. Every screenshot, PDF and page copy goes to the `linkwarden` bucket on the s3 service (SeaweedFS), which Linkwarden reads and serves itself, so the bucket stays private and the linkwarden service keeps nothing on disk.",
    },
    {
      q: "Why don't password reset emails arrive?",
      a: "The template doesn't set up email, so Linkwarden hides **Forgot Password?** and sends no mail, and there's no other way to reset a forgotten password in the app. Keep yours in a password manager; once signed in, change it under **Settings** → **Password**. To send mail, set `NEXT_PUBLIC_EMAIL_PROVIDER` to `true`, `EMAIL_FROM`, and `EMAIL_SERVER` (an SMTP URL, as a Sealed variable) on the linkwarden service and deploy: see Linkwarden's [environment variables](https://docs.linkwarden.app/self-hosting/environment-variables).",
    },
    {
      q: "Is there a Linkwarden browser extension or mobile app?",
      a: "Yes. Linkwarden's browser extension for Chrome and Firefox and its iOS and Android apps sign in to your address with your Linkwarden account and save the page you're on in one tap.",
    },
    {
      q: "Can I import my bookmarks from Pocket, Raindrop or my browser?",
      a: "Yes. Choose **Import Links** under **Settings** → **Account** (or on the dashboard before you've saved a link) and pick a browser bookmarks HTML file, a Linkwarden export, or a Wallabag, Omnivore or Pocket export. Linkwarden archives each imported link in the background, a few at a time.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the linkwarden service in the dashboard and point its DNS at your server. `NEXTAUTH_URL` and `BASE_URL` follow the first domain on the service, so sign-in and links use it after you deploy.",
    },
    {
      q: "How do I back up Linkwarden?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up all three volumes (`linkwarden-postgres-data`, `linkwarden-s3-data` and `linkwarden-meilisearch-data`) to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore them together, since links in the database point at archives in the bucket and the search index. **Settings** → **Account** → **Export Data** also downloads your links.",
    },
  ],
  pairsWith: ["n8n", "paperless-ngx", "searxng"],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
};
