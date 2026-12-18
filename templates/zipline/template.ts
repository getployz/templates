import { group, hex, postgres, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "4.8.4";

const db = postgres("postgres", { database: "zipline" });
const s3 = rustfs("s3", { sizeGb: 20, buckets: "zipline" });

const app = service("zipline", {
  image: `ghcr.io/diced/zipline:${VERSION}`,
  template: { id: "zipline", version },
  healthcheck: { path: "/api/healthcheck", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    CORE_SECRET: hex(32),
    CORE_RETURN_HTTPS_URLS: "true",
    FEATURES_HEALTHCHECK: "true",
    DATASOURCE_TYPE: "s3",
    DATASOURCE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    DATASOURCE_S3_REGION: s3.env.S3_REGION,
    DATASOURCE_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    DATASOURCE_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    DATASOURCE_S3_BUCKET: "zipline",
    DATASOURCE_S3_FORCE_PATH_STYLE: "true",
  },
});

export default template({
  id: "zipline",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Zipline",
  description: "A self-hosted ShareX upload server: share screenshots and files by link, shorten URLs, and keep it all in your own S3 bucket, on PostgreSQL.",
  category: "storage",
  icon: "zipline",
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("Zipline", ["zipline", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["zipline", "sharex", "screenshot sharing", "file sharing", "url shortener", "file upload", "storage"],
  website: "https://zipline.diced.sh",
  repository: "https://github.com/diced/zipline",
  docs: "https://zipline.diced.sh/docs",
  author: "getployz",
  primaryKeyword: "zipline self hosted",
  secondaryKeywords: [
    "zipline docker",
    "self host zipline",
    "sharex upload server",
    "sharex custom uploader self hosted",
    "self hosted screenshot sharing",
    "self hosted file sharing",
  ],
  title: "Self-host Zipline, a ShareX upload server for screenshots and files",
  summary: "Run Zipline with PostgreSQL and S3 storage on a server you rent: share screenshots and files by short link from ShareX or the browser, and shorten URLs.",
  about:
    "Zipline is an upload server you run yourself. Point ShareX, Flameshot or a shell script at it, or drop files on its web dashboard, and each screenshot, recording or file comes back as a short link you can paste anywhere. Links can expire, delete themselves after a number of views, or ask for a password, and images can be compressed and stripped of their GPS data on upload. It also shortens URLs, takes text pastes, and keeps your files in folders with tags, search and view counts.\n\nIt suits anyone who shares a lot of screenshots and wants the links on their own domain instead of a third-party host. This template runs Zipline's official image with PostgreSQL for users and file records and every upload in a private S3 bucket on RustFS, so the zipline service keeps nothing on disk. Zipline serves each file itself, so the bucket never needs a public address.",
  replaces: [
    { name: "Gyazo Pro", url: "https://gyazo.com/pricing", price: "$5.99 a month billed yearly" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026. Zipline, PostgreSQL and RustFS use about 270 MB of memory at rest; the disk is what grows with your uploads.",
  },
  firstSteps: [
    "Open your Zipline address, shown on the zipline service in the Ployz dashboard, once the deploy finishes.",
    "Zipline opens on **Set up Zipline**. Choose a username and a password and choose **Create account**: that account is the super administrator, so do it right after the deploy.",
    "Choose **Upload** → **File**, drop a screenshot or any file on the page and choose **Upload**. Zipline shows the file's link; open it or copy it to share.",
    "Open **Settings** under your username, then **Uploaders & exports**, and choose **ShareX** or **Flameshot** to download an uploader config, so every screenshot you take uploads to Zipline and puts its link on your clipboard.",
    "Add people under **Administrator** → **Users**, or create an invite link under **Administrator** → **Invites** and send it. Nobody can sign up without one unless you turn on **User Registration** under **Administrator** → **Settings** → **Features**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Zipline free?",
      a: "Yes. Zipline is open source under the MIT license, with no paid edition and no limits on users, uploads or storage. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "How do I use Zipline with ShareX?",
      a: "Sign in, open **Settings** under your username, choose **Uploaders & exports** and then **ShareX**, and download the config. Double-click the `.sxcu` file on Windows to add it as a custom uploader, and set it as ShareX's image, text and file uploader. Each screenshot then uploads to Zipline and its link lands on your clipboard. The same page makes configs for Flameshot, iShare, iTake and a shell script. The config holds your upload token; if it leaks, choose **Refresh token** under your username and download the config again.",
    },
    {
      q: "Who can see my uploads?",
      a: "Anyone with a file's link can open it: that's what the links are for, so there's no Ployz login in front of Zipline. Links are random, and Zipline's own dashboard, your files list and its settings need your Zipline account. Give a file a **Password**, a **Deletes at** time or **Max Views** under **Options** before you upload. **/robots.txt** under **Administrator** → **Settings** → **Features** is on, which keeps search engines away.",
    },
    {
      q: "Who can sign in?",
      a: "Zipline keeps its own accounts. The first person to open it creates the super administrator, and after that sign-up is off: the administrator adds people under **Administrator** → **Users**, or creates invite links under **Administrator** → **Invites**. Turn on **User Registration** under **Administrator** → **Settings** → **Features** only if anyone with the address should be able to make an account.",
    },
    {
      q: "Where are my files stored?",
      a: "In the `zipline` bucket on the template's RustFS service, on its `zipline-s3-data` volume, 20 GB to start. Grow it any time under the volume's **Settings** → **Storage limit** → **Grow** in the dashboard. Users, file records, short URLs and the settings you change in **Administrator** → **Settings** are in PostgreSQL. To keep files in your own bucket instead, such as Cloudflare R2 or Backblaze B2, change the `DATASOURCE_S3_*` variables on the zipline service to point at it and deploy; files already uploaded stay in the old bucket.",
    },
    {
      q: "How big can an upload be?",
      a: "100 MB per file by default. Change **Max File Size** under **Administrator** → **Settings** → **Files**. The dashboard splits files over 95 MB into chunks on its own, so large uploads go through.",
    },
    {
      q: "Does Zipline send email?",
      a: "No. There's no **Forgot password** link: an administrator sets a new password for a user under **Administrator** → **Users**, and you change your own under **Settings** → **Account**. For notifications of new uploads, Zipline posts to a Discord webhook or any URL from **Administrator** → **Settings** → **Discord** and **HTTP Webhook**.",
    },
    {
      q: "Can I turn on two-factor sign-in or passkeys?",
      a: "Yes. Turn on **Passkeys** or **Enable TOTP** under **Administrator** → **Settings** → **Multi-Factor Authentication**, then add yours under **Settings** → **Security**. Passkeys need **Relying Party ID** set to your Zipline address without `https://` and **Origin** to the full address. Some settings, marked in the dashboard, need a restart: redeploy the zipline service from the Ployz dashboard after saving them.",
    },
    {
      q: "Why can't I change Return HTTPS URLs or the health check in Zipline's settings?",
      a: "The template sets them with variables on the zipline service, and Zipline shows a setting that comes from a variable as read-only. `CORE_RETURN_HTTPS_URLS` is on because Ployz always serves Zipline over https, so links start with `https://`. `FEATURES_HEALTHCHECK` is on because Ployz checks Zipline through that route before each deploy goes live.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the zipline service in the dashboard and point its DNS at your server. Zipline builds links from the address you upload through, so uploads made there get links on your domain. To offer several domains to pick from when uploading, list them under **Administrator** → **Settings** → **Domains**.",
    },
    {
      q: "How is this different from Zipline's Docker Compose?",
      a: "It runs the same official `ghcr.io/diced/zipline` image with PostgreSQL like upstream's compose file, and the database password and `CORE_SECRET` generated for each install. Uploads go to S3 instead of an `uploads` folder, so the zipline service has no volume. Ployz adds the https address, health checks and deploys from the dashboard, so there's no reverse proxy to set up. The image is pinned to a full release such as 4.8.4, because Zipline publishes no major or minor tags; a template update moves it forward.",
    },
    {
      q: "How do I back up Zipline?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `zipline-s3-data` volume with your uploads and the `zipline-postgres-data` volume with users, file records and settings: see [Back up volumes](/docs/services/backups). Zipline can also export a user's files as a zip under **Settings** → **Uploaders & exports** → **New Export**.",
    },
  ],
  pairsWith: ["cloudreve", "filebrowser", "privatebin", "shlink"],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 268,
    services: {
      zipline: 191,
      postgres: 30,
      s3: 47,
    },
    diskMb: 15,
  },
};
