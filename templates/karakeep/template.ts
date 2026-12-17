import { group, input, inputRef, meilisearch, ref, seaweedfs, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const search = meilisearch("meilisearch");
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "karakeep" });

const chrome = service("chrome", {
  image: "ghcr.io/karakeep-app/karakeep-chrome:158.0.8127.88-r2",
  healthcheck: { path: "/json/version", port: 9222, timeoutSeconds: 120 },
  startCommand: [
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--disable-blink-features=AutomationControlled",
    "--window-size=1440,900",
  ],
});

const app = service("karakeep", {
  image: "ghcr.io/karakeep-app/karakeep:0.36.0",
  template: { id: "karakeep", version },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    DATA_DIR: "/data",
    DB_WAL_MODE: "true",
    LOG_LEVEL: "info",
    NEXTAUTH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    NEXTAUTH_SECRET: secret(48),
    MEILI_ADDR: search.env.MEILI_URL,
    MEILI_MASTER_KEY: search.env.MEILI_MASTER_KEY,
    BROWSER_WEB_URL: `http://${ref("chrome", "PLOYZ_PRIVATE_DOMAIN")}:9222`,
    ASSET_STORE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    ASSET_STORE_S3_REGION: s3.env.S3_REGION,
    ASSET_STORE_S3_BUCKET: "karakeep",
    ASSET_STORE_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    ASSET_STORE_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    ASSET_STORE_S3_FORCE_PATH_STYLE: "true",
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
  },
});

export default template({
  id: "karakeep",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.36",
  name: "Karakeep",
  description: "A bookmark and read-it-later app that saves links, notes and images, tags them with AI and makes them searchable, with headless Chrome, Meilisearch and S3 storage.",
  category: "productivity",
  icon: "karakeep",
  inputs: [
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Optional. Turns on AI tags and summaries for what you save. Leave it empty to tag by hand.",
      required: false,
    }),
  ],
  services: [app, chrome, search.service, s3.service],
  volumes: [volume("karakeep-data", [{ service: "karakeep", path: "/data" }], { sizeGb: 5 }), ...search.volumes, ...s3.volumes],
  groups: [group("Karakeep", ["karakeep", "chrome", "meilisearch", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["karakeep", "hoarder", "bookmarks", "bookmark manager", "read later", "ai tagging", "web archive"],
  website: "https://karakeep.app",
  repository: "https://github.com/karakeep-app/karakeep",
  docs: "https://docs.karakeep.app",
  author: "getployz",
  primaryKeyword: "karakeep docker",
  secondaryKeywords: [
    "self host karakeep",
    "karakeep self hosted",
    "karakeep docker compose",
    "hoarder self hosted",
    "pocket alternative",
    "self hosted read it later",
  ],
  title: "Self-host Karakeep with Docker, a bookmark app that tags what you save with AI",
  summary: "Run Karakeep on a server you rent: save links, notes and images, keep a readable copy of each page, and let AI tag them, with full-text search.",
  about:
    "Karakeep (formerly Hoarder) is a place to throw everything you want to keep or read later: links, quick notes, images and PDFs. For each link it opens the page in a headless Chrome, keeps the readable text, the preview image and a screenshot, and makes all of it searchable. With an OpenAI API key, or a local model through Ollama, it tags and summarizes what you save on its own; without one, you tag by hand. Lists, highlights, RSS feeds, rules and a reader view round it out, and browser extensions and iOS and Android apps save from wherever you are.\n\nThis template runs Karakeep with its own headless Chrome for crawling, Meilisearch for search, and every saved file in an S3 bucket on SeaweedFS. Karakeep keeps its database, a single SQLite file, on a small volume.",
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Headless Chrome needs about 1 GB of memory while it crawls. AI tagging with OpenAI is billed by OpenAI, usually a fraction of a cent per link.",
  },
  firstSteps: [
    "Open your Karakeep address, shown on the karakeep service in the dashboard, once the deploy finishes.",
    "Choose **Sign up** and make your account. The first account becomes the admin, so do this right after the deploy.",
    "Paste a link into the **New bookmark** box at the top of the home page and choose **Save**. Within a minute Karakeep fetches the page and adds its title, image and readable text, and with an OpenAI key it tags it too. Open the card to read the page, or pick **Screenshot** in its view menu.",
    "Close public sign-up if only you, and the people you add under **Admin settings** → **Users**, should have accounts: set `DISABLE_SIGNUPS` to `true` on the karakeep service and deploy.",
    "Install the Karakeep browser extension or mobile app, enter your address as the server and sign in, or create a key under **Settings** → **API keys** for scripts and shortcuts.",
  ],
  faqs: [
    {
      q: "Is self-hosted Karakeep free?",
      a: "Yes. Karakeep is open source under the AGPL-3.0 license, with no limit on bookmarks or users when you host it. You pay your hosting provider, and OpenAI for AI tagging if you turn it on.",
    },
    {
      q: "How do I turn on AI tagging?",
      a: "Fill in the OpenAI API key at install, or later set `OPENAI_API_KEY` (as a Sealed variable) on the karakeep service and deploy. Karakeep then tags every new link, note and image, and you can tag older ones with **Regenerate AI tags** under **Admin settings** → **Background jobs**. To use a local model instead, deploy the Ollama template, set `OLLAMA_BASE_URL` to its address and `INFERENCE_TEXT_MODEL` and `INFERENCE_IMAGE_MODEL` to models you've pulled: see Karakeep's [AI providers](https://docs.karakeep.app/configuration/different-ai-providers).",
    },
    {
      q: "Who becomes the Karakeep admin?",
      a: "The first account made with **Sign up**. It sees **Admin settings** in the menu under your initial, where you add users, reset their passwords and rerun background jobs. Karakeep keeps its own accounts, so there's no Ployz login in front of it, and the browser extension and mobile apps sign in with the same account.",
    },
    {
      q: "Can strangers sign up to my Karakeep?",
      a: "Yes, until you close sign-up. Set `DISABLE_SIGNUPS` to `true` on the karakeep service and deploy, and **Sign up** then says **Sign-up unavailable**; the admin then adds people under **Admin settings** → **Users**. Everything people save is private to them unless they share a list.",
    },
    {
      q: "What does Karakeep save for each link?",
      a: "The title, description and preview image, the readable text of the page, and a screenshot, taken by the headless Chrome in the chrome service. A link's view menu can also save a PDF or a full copy of that page on request. To keep them for every link, set `CRAWLER_STORE_PDF` or `CRAWLER_FULL_PAGE_ARCHIVE` to `true` on the karakeep service and deploy.",
    },
    {
      q: "Where is my data stored?",
      a: "Users, bookmarks, tags and lists are in Karakeep's SQLite database on the `karakeep-data` volume. Screenshots, images, PDFs and uploads go to the `karakeep` bucket on the s3 service (SeaweedFS), which Karakeep reads and serves itself, so the bucket needs no public address. Meilisearch keeps the search index, which Karakeep can rebuild from the database under **Admin settings** → **Background jobs**.",
    },
    {
      q: "Why doesn't Forgot your password work?",
      a: "The template doesn't set up email, so Karakeep answers a reset request with \"Reset password isn't enabled\" and sends no mail; it doesn't write reset links to its logs. Keep your password in a password manager. The admin can set a new password for any other user under **Admin settings** → **Users** → **Reset password**. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (Sealed) and `SMTP_FROM` on the karakeep service and deploy.",
    },
    {
      q: "Can I import my bookmarks from Pocket, Omnivore or my browser?",
      a: "Yes. Under **Settings** → **Import / export**, pick a browser bookmarks HTML file or an export from Pocket, Instapaper, Omnivore, Matter, Readwise Reader, Linkwarden, OneTab or another Karakeep. Karakeep crawls and tags each imported link in the background.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the karakeep service in the dashboard and point its DNS at your server. `NEXTAUTH_URL` follows the first domain on the service, so sign-in and shared links use it after you deploy.",
    },
    {
      q: "How do I back up Karakeep?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up all three volumes (`karakeep-data`, `karakeep-s3-data` and `karakeep-meilisearch-data`) to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore `karakeep-data` and `karakeep-s3-data` together, since bookmarks in the database point at files in the bucket. **Settings** → **Import / export** also downloads your bookmarks.",
    },
  ],
  pairsWith: ["ollama", "n8n", "linkwarden"],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
};
