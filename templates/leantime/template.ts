import { group, hex, mariadb, redis, ref, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "3.18.0";

const db = mariadb("mariadb", { database: "leantime" });
const cache = redis("redis");
// Leantime proxies file downloads itself, but shows an uploaded company logo through a presigned link straight to the
// S3 store, so the store needs a public address.
const s3 = rustfs("s3", { sizeGb: 10, buckets: "leantime", public: true });

const app = service("leantime", {
  image: `leantime/leantime:${VERSION}`,
  template: { id: "leantime", version },
  healthcheck: { path: "/health", port: 8080 },
  public: { port: 8080 },
  env: {
    LEAN_APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    LEAN_DB_HOST: db.env.MYSQLHOST,
    LEAN_DB_PORT: db.env.MYSQLPORT,
    LEAN_DB_USER: db.env.MYSQLUSER,
    LEAN_DB_PASSWORD: db.env.MYSQLPASSWORD,
    LEAN_DB_DATABASE: db.env.MYSQLDATABASE,
    LEAN_SESSION_PASSWORD: hex(32),
    LEAN_LOG_CHANNELS: "stderr",
    LEAN_USE_REDIS: "true",
    LEAN_REDIS_SCHEME: "tcp",
    LEAN_REDIS_HOST: cache.env.REDISHOST,
    LEAN_REDIS_PORT: cache.env.REDISPORT,
    LEAN_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    LEAN_USE_S3: "true",
    LEAN_S3_END_POINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    LEAN_S3_USE_PATH_STYLE_ENDPOINT: "true",
    LEAN_S3_REGION: s3.env.S3_REGION,
    LEAN_S3_KEY: s3.env.S3_ACCESS_KEY_ID,
    LEAN_S3_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
    LEAN_S3_BUCKET: "leantime",
  },
});

export default template({
  id: "leantime",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Leantime",
  description: "Open-source project management for non-project managers: tasks, kanban, timelines, goals and timesheets, on MariaDB.",
  category: "productivity",
  icon: "leantime",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Leantime", ["leantime", "mariadb", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["leantime", "project management", "kanban", "gantt", "timesheets", "jira alternative", "mariadb"],
  website: "https://leantime.io",
  repository: "https://github.com/Leantime/leantime",
  docs: "https://docs.leantime.io",
  author: "getployz",
  primaryKeyword: "leantime self hosted",
  secondaryKeywords: [
    "self host leantime",
    "leantime docker",
    "leantime docker compose",
    "open source project management",
    "self hosted project management",
    "asana alternative self hosted",
  ],
  title: "Self-host Leantime, open-source project management for everyone",
  summary: "Run Leantime on MariaDB on a server you rent: projects, tasks, kanban boards, timelines, goals and timesheets for your team, with no per-user bill.",
  about:
    "Leantime is an open-source project management system built for people who aren't project managers, with ADHD and dyslexia in mind. Each project has To-Dos you can see as a kanban board, a table or a list, milestones on a Gantt-style timeline, sprints, goals and idea boards, a wiki, file uploads and comments. A personal **My Work** dashboard shows what's due today, and timesheets track the hours spent on each task.\n\nIt suits a small team or company that wants one place for plans and tasks without paying Asana, Monday or Jira per seat. This template runs Leantime's official image on MariaDB, keeps sessions and cache in Redis and uploaded files in an S3 store, so the leantime service keeps nothing on disk. Leantime's own installer opens on your address after the first deploy, and you create the owner account there.",
  replaces: [
    { name: "Asana Starter", url: "https://asana.com/pricing", price: "$10.99 per user a month, billed yearly" },
    { name: "Monday.com Standard", url: "https://monday.com/pricing", price: "$12 per seat a month, billed yearly" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Leantime address, shown on the leantime service in the Ployz dashboard, once the deploy finishes.",
    "Leantime opens on its installer. Enter your email, first and last name and your company name, and choose **Install**. On the next page, set your password and step through a few display preferences to **Complete Sign up**; you're the owner of this Leantime.",
    "Leantime asks for one task that's on your mind and puts it in **My Project**, a starter project with a Getting Started checklist. For your own work, open **Projects** at the top, choose **Start something new**, name the project and choose **Save**.",
    "In the project, open **To-Dos**, choose **New** → **Add To-Do**, give it a title, an assignee and a due date, and choose **Save**. On the kanban board, drag the card from **New** to **In Progress**.",
    "To bring in your team, open **Company** → **User Management**, choose **Add User**, pick a role and the projects they join, and choose **Invite User**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Leantime free?",
      a: "Yes. Leantime is open source under the AGPL-3.0, with no limit on users or projects. You pay your hosting provider for the server. Leantime also sells optional plugins and a hosted cloud; this template doesn't include either.",
    },
    {
      q: "How do I sign in the first time?",
      a: "There's no default login. After the first deploy, Leantime opens on its installer at your address: you enter your email, name and company, then set your password, and that account owns the Leantime. Until someone completes it, the installer is open to whoever reaches the address first, so finish it as soon as the deploy is done.",
    },
    {
      q: "Who can open my Leantime?",
      a: "Only people with a Leantime account. Anyone with the address sees the sign-in page, and there's no open sign-up: the owner or an admin adds people under **Company** → **User Management**. Leantime keeps its own accounts, so there's no Ployz login in front of it. Two-factor sign-in is under your profile → **Two-factor Authentication**.",
    },
    {
      q: "Does Leantime send email?",
      a: "Not until you give it a mail server. Without one, invitations, password resets and notifications aren't delivered, and Leantime only logs that the send failed. When you add a user, open them under **Company** → **User Management** and choose **Copy Invitation Link** to send it yourself. To send mail, add `LEAN_EMAIL_USE_SMTP` set to `true`, `LEAN_EMAIL_SMTP_HOSTS`, `LEAN_EMAIL_SMTP_PORT`, `LEAN_EMAIL_SMTP_USERNAME`, a Sealed `LEAN_EMAIL_SMTP_PASSWORD` and `LEAN_EMAIL_RETURN` (the sender address) to the leantime service, and deploy. Set `LEAN_EMAIL_SMTP_SECURE` to `tls` for port 587 or `ssl` for port 465.",
    },
    {
      q: "Where does Leantime keep my data?",
      a: "Projects, tasks, comments, timesheets, users and settings are in the MariaDB service. Uploaded files, avatars and your company logo are in the S3 store (RustFS) in the template, and sessions and cache in Redis. The leantime service keeps nothing on disk, so it can move between servers. The S3 store has its own public address, because Leantime shows your company logo through a time-limited link to it; every other file is checked and served by Leantime. The template generates `LEAN_SESSION_PASSWORD`, which signs sessions and encrypts stored secrets such as API keys; keep it.",
    },
    {
      q: "Can I connect Leantime to other tools?",
      a: "Yes. Under **Company** → **Company Settings** → **API Keys**, an admin creates a key for Leantime's JSON-RPC API at `/api/jsonrpc`. AI assistants such as Claude and ChatGPT connect to Leantime's built-in MCP server by signing in with OAuth. Leantime also imports To-Dos from CSV files.",
    },
    {
      q: "Can I add Leantime's marketplace plugins?",
      a: "Plugins install into Leantime's own files, which this template doesn't keep, so a plugin would vanish at the next deploy. Leantime's core features (projects, To-Dos, timelines, goals, wiki, timesheets and the API) need no plugin.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the leantime service in the dashboard, point its DNS at your server, and deploy. `LEAN_APP_URL` follows the service's domain, so links in emails use the new address.",
    },
  ],
  license: "AGPL-3.0-only",
  pairsWith: ["kimai", "wekan", "planka", "plane", "outline", "mailpit"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 335,
    services: {
      leantime: 165,
      mariadb: 126,
      redis: 8,
      s3: 36,
    },
    diskMb: 6,
  },
};
