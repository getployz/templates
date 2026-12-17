import { group, postgres, redis, seaweedfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "vikunja" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "vikunja" });

const app = service("vikunja", {
  image: "vikunja/vikunja:2",
  template: { id: "vikunja", version },
  healthcheck: { path: "/health", port: 3456, timeoutSeconds: 120 },
  public: { port: 3456 },
  env: {
    VIKUNJA_SERVICE_PUBLICURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    VIKUNJA_SERVICE_SECRET: secret(48),
    VIKUNJA_SERVICE_ENABLEREGISTRATION: "true",
    VIKUNJA_SERVICE_IPEXTRACTIONMETHOD: "xff",
    VIKUNJA_SERVICE_TRUSTEDPROXIES: "10.210.0.0/16,fdcd::/16",
    VIKUNJA_DATABASE_TYPE: "postgres",
    VIKUNJA_DATABASE_HOST: db.env.PGHOST,
    VIKUNJA_DATABASE_USER: db.env.PGUSER,
    VIKUNJA_DATABASE_PASSWORD: db.env.PGPASSWORD,
    VIKUNJA_DATABASE_DATABASE: db.env.PGDATABASE,
    VIKUNJA_REDIS_ENABLED: "true",
    VIKUNJA_REDIS_HOST: `${cache.env.REDISHOST}:${cache.env.REDISPORT}`,
    VIKUNJA_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    VIKUNJA_KEYVALUE_TYPE: "redis",
    VIKUNJA_FILES_TYPE: "s3",
    VIKUNJA_FILES_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    VIKUNJA_FILES_S3_REGION: s3.env.S3_REGION,
    VIKUNJA_FILES_S3_BUCKET: "vikunja",
    VIKUNJA_FILES_S3_ACCESSKEY: s3.env.S3_ACCESS_KEY_ID,
    VIKUNJA_FILES_S3_SECRETKEY: s3.env.S3_SECRET_ACCESS_KEY,
    VIKUNJA_FILES_S3_USEPATHSTYLE: "true",
  },
});

export default template({
  id: "vikunja",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "Vikunja",
  description: "An open-source to-do and project app with lists, kanban boards, Gantt charts and tables, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "vikunja",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Vikunja", ["vikunja", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["vikunja", "to-do", "task manager", "kanban", "project management", "gantt", "todoist alternative", "trello alternative"],
  website: "https://vikunja.io",
  repository: "https://github.com/go-vikunja/vikunja",
  docs: "https://vikunja.io/docs",
  author: "getployz",
  primaryKeyword: "vikunja docker",
  secondaryKeywords: [
    "self host vikunja",
    "vikunja self hosted",
    "vikunja docker compose",
    "vikunja postgres",
    "self hosted todo app",
    "self hosted kanban board",
    "todoist alternative",
  ],
  title: "Self-host Vikunja with Docker, an open-source to-do and kanban app",
  summary: "Run Vikunja on your own server with PostgreSQL, Redis and S3 storage: to-do lists, kanban boards, Gantt charts and an API for your tasks and projects.",
  about:
    "Vikunja is a to-do app that grows into a project tool. Tasks live in projects, and every project opens as a list, a Gantt chart, a table or a kanban board, so the same tasks work as a checklist for one person or a board for a team. Tasks take due dates, reminders, repeats, labels, priorities, assignees, comments and attachments, and a quick-add box understands phrases like `Pay rent *bills tomorrow`. Share a project with other users, teams or a public link, sync tasks to your phone's calendar over CalDAV, and import from TickTick, WeKan, Planka or a CSV file.\n\nThis template runs Vikunja's single container, which serves both the web app and its REST API, with PostgreSQL for tasks and users, Redis as its shared cache, and every attachment, avatar and project background in an S3 bucket on SeaweedFS, so the vikunja service keeps nothing on disk.",
  replaces: [
    {
      name: "Todoist Pro",
      url: "https://www.todoist.com/pricing",
      price: "$5 a month billed yearly",
    },
    {
      name: "Trello Standard",
      url: "https://trello.com/pricing",
      price: "$5 per user a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The four services used about 300 MB of memory together on a test deploy, and the volumes reserve 20 GB of disk.",
  },
  firstSteps: [
    "Open your Vikunja address, shown on the vikunja service in the Ployz dashboard, once the deploy finishes.",
    "Choose **Create account** under the sign-in form and make your account; Vikunja signs you straight in. Anyone with the address can do the same until you close sign-up, so make your account right after the deploy.",
    "Choose **New project**, name it and add a few tasks in the box at the top. Switch the project to **Kanban** to see them as cards you drag between buckets, and open a task to add a due date, a label or an attachment.",
    "Close public sign-up once you and your team have accounts: set `VIKUNJA_SERVICE_ENABLEREGISTRATION` to `false` on the vikunja service and deploy. The **Create account** link goes away, and existing accounts keep working.",
    "For scripts and integrations, create a token under **Settings** → **API Tokens** and send it as `Authorization: Bearer <token>` to `https://<your address>/api/v1/`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Vikunja free?",
      a: "Yes. Vikunja is open source under the AGPL-3.0 license, and lists, kanban, Gantt, tables, sharing, CalDAV, webhooks and the API all work with no limit on users or tasks. Vikunja sells a hosted plan, and a few extras such as the admin panel and time tracking need a paid license key, which this template doesn't set. On your own server you pay only your hosting provider.",
    },
    {
      q: "Can strangers sign up to my Vikunja?",
      a: "Yes, until you close sign-up. Set `VIKUNJA_SERVICE_ENABLEREGISTRATION` to `false` on the vikunja service and deploy: the **Create account** link goes away and the sign-up API refuses new accounts. To add someone later, set it back to `true`, let them sign up, and close it again. Projects stay private to their owner unless shared, so a stranger's account can't see your tasks.",
    },
    {
      q: "Is there an admin account?",
      a: "Not by default. Every Vikunja account is equal and owns its own projects, which it shares with other users, teams or a link. Vikunja's admin panel, for managing all users, is one of the paid extras. Vikunja keeps its own accounts, so there's no Ployz login in front of it, and the people you share with sign in to Vikunja without a Ployz account.",
    },
    {
      q: "Why don't password reset emails arrive?",
      a: "The template doesn't set up email, so Vikunja sends no mail at all: **Forgot your password?** says a reset link was sent, but none is, and reminders show only in the app. Nothing about the reset is written to the logs either. Keep your password in a password manager; once signed in, change it under **Settings** → **Update Your Password**. To send mail, set `VIKUNJA_MAILER_ENABLED` to `true` with `VIKUNJA_MAILER_HOST`, `VIKUNJA_MAILER_PORT`, `VIKUNJA_MAILER_USERNAME`, `VIKUNJA_MAILER_PASSWORD` (as a Sealed variable) and `VIKUNJA_MAILER_FROMEMAIL` on the vikunja service and deploy, plus `VIKUNJA_MAILER_FORCESSL` set to `true` for a server on port 465: see Vikunja's [configuration options](https://vikunja.io/docs/config-options/#mailer).",
    },
    {
      q: "Where are my tasks and attachments stored?",
      a: "Projects, tasks, comments and users are in the PostgreSQL service. Attachments, avatars and project backgrounds go to the `vikunja` bucket on the s3 service (SeaweedFS). Vikunja reads the files and serves them itself, so the bucket has no public address. Redis keeps Vikunja's cache, which it can rebuild. The vikunja service keeps nothing on disk, so it can move between Servers freely.",
    },
    {
      q: "How do I use the Vikunja API?",
      a: "Create a token under **Settings** → **API Tokens**, pick what it may do and when it expires, and send it as `Authorization: Bearer <token>`. For example `GET https://<your address>/api/v1/projects` lists your projects and `PUT /api/v1/projects/<id>/tasks` with `{\"title\": \"…\"}` adds a task. The full reference is at `https://<your address>/api/v1/docs`.",
    },
    {
      q: "Can I use the Vikunja mobile app or my phone's calendar?",
      a: "Yes. The official Vikunja app for Android, iPhone and iPad signs in with your address, and the web app also installs from your phone's browser. Tasks sync to calendar and reminders apps over CalDAV at `https://<your address>/dav/`: see Vikunja's [CalDAV guide](https://vikunja.io/docs/caldav).",
    },
    {
      q: "Can I import from Todoist, Trello or Microsoft To Do?",
      a: "Yes. Under **Settings** → **Import from other services**, Vikunja imports a Vikunja export, a TickTick backup, a WeKan or Planka export, or a CSV file. The direct Todoist, Trello and Microsoft To Do imports sign in to those services, so each needs an app you register with them and its keys set as variables on the vikunja service: see Vikunja's [migration options](https://vikunja.io/docs/config-options/#migration).",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the vikunja service in the dashboard and point its DNS at your server. `VIKUNJA_SERVICE_PUBLICURL` follows the first domain on the service, so links and CalDAV use it after you deploy.",
    },
    {
      q: "How do I back up Vikunja?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes (`vikunja-postgres-data`, `vikunja-s3-data` and `vikunja-redis-data`) to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore the database and the bucket together, since tasks point at attachments in the bucket. **Settings** → **Export your Vikunja data** also prepares a copy of your own projects, which you download from the same page once it's ready.",
    },
  ],
  pairsWith: ["n8n", "nextcloud", "outline"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-17",
};
