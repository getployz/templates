import { readFileSync } from "node:fs";
import { config, group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const caddyfile = readFileSync(new URL("./files/Caddyfile", import.meta.url), "utf8");

// AppFlowy keeps AI search embeddings with pgvector, which this PostgreSQL build carries.
const db = postgres("postgres", { database: "appflowy", vectorchord: true });
const cache = redis("redis");
// AppFlowy signs file links for its private S3 address; the appflowy front service serves them at /minio-api.
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "appflowy" });

const publicUrl = `https://${ref("appflowy", "PLOYZ_PUBLIC_DOMAIN")}`;
const gotrueUrl = `http://${ref("gotrue", "PLOYZ_PRIVATE_DOMAIN")}:9999`;
const cloudUrl = `http://${ref("cloud", "PLOYZ_PRIVATE_DOMAIN")}:8000`;

const storage = {
  APPFLOWY_S3_USE_MINIO: "true",
  APPFLOWY_S3_MINIO_URL: s3.env.S3_ENDPOINT,
  APPFLOWY_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  APPFLOWY_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  APPFLOWY_S3_BUCKET: "appflowy",
  APPFLOWY_S3_REGION: s3.env.S3_REGION,
};

const gotrue = service("gotrue", {
  image: "appflowyinc/gotrue:0.23.0",
  healthcheck: { path: "/health", port: 9999, timeoutSeconds: 120 },
  env: {
    PORT: "9999",
    DATABASE_URL: `${db.env.DATABASE_URL}?search_path=auth`,
    GOTRUE_DB_DRIVER: "postgres",
    API_EXTERNAL_URL: `${publicUrl}/gotrue`,
    GOTRUE_SITE_URL: "appflowy-flutter://",
    GOTRUE_URI_ALLOW_LIST: "**",
    GOTRUE_JWT_SECRET: hex(32),
    GOTRUE_JWT_EXP: "604800",
    GOTRUE_JWT_ADMIN_GROUP_NAME: "supabase_admin",
    GOTRUE_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    GOTRUE_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    GOTRUE_DISABLE_SIGNUP: "true",
    GOTRUE_MAILER_AUTOCONFIRM: "true",
    GOTRUE_MAILER_URLPATHS_CONFIRMATION: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_INVITE: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_RECOVERY: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE: "/gotrue/verify",
  },
});

const cloud = service("cloud", {
  image: "appflowyinc/appflowy_cloud:0.23.0",
  healthcheck: { path: "/api/health", port: 8000, timeoutSeconds: 300 },
  env: {
    RUST_LOG: "info",
    APPFLOWY_ENVIRONMENT: "production",
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_WEB_URL: publicUrl,
    APPFLOWY_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_DATABASE_MAX_CONNECTIONS: "40",
    APPFLOWY_REDIS_URI: cache.env.REDIS_URL,
    APPFLOWY_GOTRUE_BASE_URL: gotrueUrl,
    APPFLOWY_GOTRUE_JWT_SECRET: ref("gotrue", "GOTRUE_JWT_SECRET"),
    APPFLOWY_ACCESS_CONTROL: "true",
    ...storage,
    APPFLOWY_S3_CREATE_BUCKET: "true",
    APPFLOWY_S3_PRESIGNED_URL_ENDPOINT: `${publicUrl}/minio-api`,
    AI_ENABLED: "false",
    APPFLOWY_SEARCH_ENABLED: "true",
    APPFLOWY_SEARCH_SERVICE_URL: `http://${ref("search", "PLOYZ_PRIVATE_DOMAIN")}:4002`,
    APPFLOWY_MCP_BASE_URL: "",
  },
});

const worker = service("worker", {
  image: "appflowyinc/appflowy_worker:0.23.0",
  healthcheck: { path: "/ready", port: 4001, timeoutSeconds: 300 },
  after: ["cloud"],
  env: {
    RUST_LOG: "info",
    APPFLOWY_ENVIRONMENT: "production",
    APPFLOWY_WORKER_ENVIRONMENT: "production",
    APPFLOWY_WORKER_PORT: "4001",
    APPFLOWY_WORKER_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_WORKER_DATABASE_NAME: db.env.PGDATABASE,
    APPFLOWY_WORKER_REDIS_URL: cache.env.REDIS_URL,
    APPFLOWY_WORKER_IMPORT_TICK_INTERVAL: "30",
    ...storage,
    AI_ENABLED: "false",
  },
});

// Search exits until appflowy-cloud has created its tables, and the two start together on a new install.
const search = service("search", {
  image: "appflowyinc/appflowy_search:0.23.0",
  healthcheck: { path: "/health", port: 4002, timeoutSeconds: 300 },
  startCommand: ["bash", "-c", 'trap "kill $!; wait $!; exit" TERM; until appflowy_search & wait $!; do sleep 5 & wait $!; done'],
  env: {
    RUST_LOG: "info",
    APPFLOWY_SEARCH_HOST: "[::]",
    APPFLOWY_SEARCH_PORT: "4002",
    APPFLOWY_SEARCH_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_SEARCH_REDIS_URL: cache.env.REDIS_URL,
    APPFLOWY_WEB_URL: publicUrl,
    APPFLOWY_GOTRUE_JWT_SECRET: ref("gotrue", "GOTRUE_JWT_SECRET"),
    ...storage,
    APPFLOWY_BACKGROUND_INDEXER_ENABLED: "true",
    APPFLOWY_KEYWORD_SEARCH_ENABLED: "true",
    APPFLOWY_KEYWORD_WORKER_ENABLED: "true",
    APPFLOWY_KEYWORD_INDEX_DIR: "/var/lib/appflowy/keyword_index",
    AI_ENABLED: "false",
  },
});

const admin = service("admin", {
  image: "appflowyinc/admin_frontend:0.22.8",
  healthcheck: { path: "/console/login", port: 3000, timeoutSeconds: 120 },
  env: {
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_GOTRUE_BASE_URL: gotrueUrl,
    ADMIN_FRONTEND_APPFLOWY_CLOUD_URL: cloudUrl,
  },
});

const web = service("web", {
  image: "appflowyinc/appflowy_web:0.22.7",
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 120 },
  env: {
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_GOTRUE_BASE_URL: `${publicUrl}/gotrue`,
    APPFLOWY_WS_BASE_URL: `wss://${ref("appflowy", "PLOYZ_PUBLIC_DOMAIN")}/ws/v2`,
    APPFLOWY_MCP_BASE_URL: "",
  },
});

const front = service("appflowy", {
  image: "caddy:2",
  template: { id: "appflowy", version },
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    GOTRUE: `${ref("gotrue", "PLOYZ_PRIVATE_DOMAIN")}:9999`,
    CLOUD: `${ref("cloud", "PLOYZ_PRIVATE_DOMAIN")}:8000`,
    ADMIN: `${ref("admin", "PLOYZ_PRIVATE_DOMAIN")}:3000`,
    WEB: `${ref("web", "PLOYZ_PRIVATE_DOMAIN")}:80`,
    S3: `${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}:8333`,
  },
});

export default template({
  id: "appflowy",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.23",
  name: "AppFlowy",
  description: "AppFlowy Cloud, the Notion alternative with docs, wikis, databases and kanban boards, with its web app and admin console on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "appflowy",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to AppFlowy's admin console at /console with this email, then create your own AppFlowy account there. It doesn't need to receive mail.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 72 characters. You sign in to the admin console with it. Changing it later doesn't change the admin's password.",
      minLength: 8,
      maxLength: 72,
    }),
  ],
  services: [front, cloud, gotrue, worker, search, admin, web, db.service, cache.service, s3.service],
  volumes: [volume("search-index", [{ service: "search", path: "/var/lib/appflowy/keyword_index" }], { sizeGb: 5 }), ...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("proxy", [{ name: "Caddyfile", content: caddyfile }], [{ service: "appflowy", path: "/etc/caddy" }])],
  groups: [group("AppFlowy", ["appflowy", "cloud", "gotrue", "worker", "search", "admin", "web", "postgres", "redis", "s3"])],
});


export const meta: TemplateMeta = {
  tags: ["appflowy", "notion alternative", "notes", "wiki", "docs", "kanban", "knowledge base", "postgres"],
  website: "https://appflowy.com",
  repository: "https://github.com/AppFlowy-IO/AppFlowy-SelfHost-Commercial",
  docs: "https://appflowy.com/docs/Step-by-step-Self-Hosting-Guide---From-Zero-to-Production",
  author: "getployz",
  primaryKeyword: "appflowy self hosted",
  secondaryKeywords: ["self host appflowy", "appflowy cloud self hosted", "appflowy docker", "appflowy docker compose", "notion alternative self hosted", "deploy appflowy"],
  title: "Self-host AppFlowy Cloud, the Notion alternative, on your own server",
  summary: "Run AppFlowy Cloud with its web app and admin console on a server you rent: docs, wikis, databases and boards that sync live to every browser and device.",
  about:
    "AppFlowy is a workspace for notes, docs, wikis and projects, in the spirit of Notion. Pages hold rich text, to-do lists, code, images and files, and databases show the same rows as a grid, a kanban board or a calendar. It has desktop apps for macOS, Windows and Linux and mobile apps for iOS and Android, which sync with your server in real time and keep working offline.\n\nThis template runs AppFlowy Cloud, AppFlowy's server, with AppFlowy Web in the browser and the admin console at `/console`. Its auth service, background worker and search service run beside it, on PostgreSQL with pgvector, Redis for queues and an S3 store for images and files. A small Caddy front service puts them all on one https address, as AppFlowy's own nginx setup does. None of the app services keeps anything on disk except the search index.",
  replaces: [
    {
      name: "AppFlowy Cloud Pro",
      url: "https://appflowy.com/pricing",
      price: "$12 per member a month billed yearly",
    },
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pick more disk for a workspace with many images and files.",
  },
  firstSteps: [
    "Once the deploy finishes, open your AppFlowy address, shown on the appflowy service in the dashboard, and add `/console` to it. Sign in to the admin console with the admin email and password you chose at install. That account manages the server; it doesn't take a seat and can't open the web app.",
    "In **Users**, choose **Create User**, enter your own email and choose **Create**. Open the **⋯** menu on your new user, choose **Create Password**, and set a password with a lowercase and an uppercase letter, a number and a special character.",
    "Open your AppFlowy address, enter your email, choose **Continue with password** and sign in. AppFlowy opens **My Workspace** with a **Getting started** page.",
    "Choose **New page**, pick **General** and **Add**, type a title, then type `/image` to upload a picture. Your page saves to your server as you type, and every browser and app signed in to it sees your edits live.",
  ],
  faqs: [
    {
      q: "Is self-hosted AppFlowy free?",
      a: "Yes, for one member. AppFlowy's self-hosted server is free for one user seat with up to three guest editors, unlimited workspaces and pages, and page publishing. More members, SSO and other team features need a paid self-hosted license, which you buy from **Upgrade Plan** in the admin console. The server images are AppFlowy's own commercial build, not open source; AppFlowy Web and the desktop and mobile apps are open source under the AGPL. You pay your hosting provider for the server.",
    },
    {
      q: "Why can't I sign in to the web app with the admin account?",
      a: "The admin account from your install inputs is AppFlowy's system admin. It signs in to the admin console at `/console` to manage users and settings, takes no seat, and gets no workspace, so the web app sends it back to the sign-in page. Create your own user in the console under **Users** → **Create User**, give it a password from its **⋯** menu with **Create Password**, and sign in to the web app with that.",
    },
    {
      q: "Who can open my AppFlowy?",
      a: "Anyone with the address reaches AppFlowy's sign-in page, but new sign-ups are turned off, so only users you create in the admin console can sign in. AppFlowy keeps its own accounts, so there's no Ployz login in front of it, and the desktop and mobile apps sign in with the same accounts. To let people sign up themselves, set `GOTRUE_DISABLE_SIGNUP` to `false` on the appflowy-gotrue service and deploy; each new member still needs a free seat.",
    },
    {
      q: "Does AppFlowy send email?",
      a: "Not as set up here. There's no mail server, so **Continue with email** (a magic link) and **Forgot password?** send nothing, and nothing with a sign-in link shows up in the logs. Sign in with **Continue with password**, and set a forgotten password from the user's **⋯** menu in the admin console. To send mail, set the `GOTRUE_SMTP_*` variables on the appflowy-gotrue service and the `APPFLOWY_MAILER_SMTP_*` variables on the appflowy-cloud and appflowy-worker services, as the README lists.",
    },
    {
      q: "Can I use the AppFlowy desktop and mobile apps with my server?",
      a: "Yes. In the desktop app, open **Settings** → **Cloud Settings**, pick **AppFlowy Cloud Self-hosted** under **Cloud server**, enter your AppFlowy address with `https://`, and sign in with your user. The mobile apps have the same option. Your pages then sync between the apps and the web.",
    },
    {
      q: "How do I invite people?",
      a: "The free tier has one member seat, which your first user takes, and up to three guest editors. Guests are invited by email from **Share** at the top of a page, so set up mail first: without it AppFlowy says \"We couldn't send the email\" and adds nobody, and the admin console can't create a second user once the seat is taken. Adding more members needs a paid license from **Upgrade Plan** in the admin console.",
    },
    {
      q: "Where does AppFlowy keep my data?",
      a: "Pages, databases, users and settings live in the PostgreSQL service, with large documents moved into the S3 store. Images and files go to the S3 store's `appflowy` bucket, and Redis holds AppFlowy's job queues. The appflowy-search service keeps its keyword index on the `appflowy-search-index` volume and can rebuild it. The template generates the key that signs sign-in tokens, so keep `GOTRUE_JWT_SECRET` on the appflowy-gotrue service as it is.",
    },
    {
      q: "Why is there a Caddy service in front?",
      a: "AppFlowy expects its web app, server, auth service, admin console and file links on one address, split by path, which AppFlowy's own setup does with nginx. The appflowy service is a small Caddy proxy that does the same: `/api` and `/ws` go to the server, `/gotrue` to the auth service, `/console` to the admin console, `/minio-api` to the private S3 store, and everything else to the web app.",
    },
    {
      q: "Does AI work?",
      a: "No. AppFlowy's AI features need AppFlowy's AI service and an OpenAI key, which this template doesn't include, so AI is turned off. Keyword search across your pages works without it.",
    },
    {
      q: "How do I back up AppFlowy?",
      a: "Back up the postgres service and the `appflowy-s3-data` volume. Ployz takes automatic snapshots of volumes, but they stay on the same server; keep a copy somewhere else. You can also export pages from AppFlowy itself.",
    },
  ],
  pairsWith: ["affine", "outline", "excalidraw"],
  license: "LicenseRef-AppFlowy-Self-Hosted",
  licenseNote: "The server images are AppFlowy's own self-hosted build under its commercial license, free for one member with up to three guest editors; AppFlowy Web and the desktop and mobile apps are AGPL-3.0.",
  verified: "2026-12-17",
};
