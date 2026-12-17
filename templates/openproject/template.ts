import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["openproject", "project-management", "work-packages", "gantt", "agile", "scrum", "jira-alternative", "postgres"],
  website: "https://www.openproject.org",
  repository: "https://github.com/opf/openproject",
  docs: "https://www.openproject.org/docs/",
  author: "getployz",
  primaryKeyword: "openproject docker",
  secondaryKeywords: [
    "self host openproject",
    "openproject self hosted",
    "openproject docker compose",
    "openproject community edition",
    "deploy openproject",
    "jira alternative",
    "ms project alternative",
  ],
  title: "Self-host OpenProject with Docker: open-source project management",
  summary: "Run OpenProject Community on PostgreSQL with attachments in S3 on your own server: work packages, Gantt charts, boards and time tracking for your team.",
  about: "OpenProject is open-source project management software. Each project tracks its work as work packages (tasks, features, bugs, milestones) with assignees, dates and custom fields, and shows them as lists, Gantt charts, Scrum and Kanban boards, or a team planner. It adds time and cost tracking, a wiki, meetings with agendas, news, documents and file attachments, with fine-grained roles per project.\n\nIt suits a team that wants Jira, Asana or MS Project style planning without paying per user or putting project data in someone else's cloud. This template runs OpenProject Community from its official image as a web service and a background worker on PostgreSQL, with Memcached as its cache, attachments in an S3 store, and the Hocuspocus server that lets people edit documents together. Neither OpenProject service keeps a volume.",
  replaces: [
    {
      name: "Jira Standard",
      url: "https://www.atlassian.com/software/jira/pricing",
      price: "$7.53 per user a month",
    },
    {
      name: "Asana Starter",
      url: "https://asana.com/pricing",
      price: "$10.99 per user a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your OpenProject address, shown on the openproject service in the dashboard, once the deploy finishes. The first deploy sets up the database before OpenProject starts, which takes a few minutes.",
    "Sign in as `admin` with the password `admin`. OpenProject makes you choose a new password straight away, so do it right after the deploy, before you share the address.",
    "Choose the green **+** at the top → **New project**, pick **Blank project**, give it a name and choose **Complete**.",
    "In the project, open **Work packages** → **+ Create** → **Task**, give it a subject, an assignee and a finish date, drop a file on **Attach files**, and choose **Save**. Switch to **Gantt charts** or **Boards** to plan the work.",
    "Add your team under **Administration** → **Users and permissions** → **Users** → **+ User**, then set a password on each person's page and share it with them; OpenProject asks them to pick their own when they first sign in. **Invite user** sends an invitation email, so it works only once you've set up email (see the FAQ).",
  ],
  faqs: [
    {
      q: "Is self-hosted OpenProject free?",
      a: "Yes. OpenProject Community is open source under the GPL-3.0, with no limit on users or projects, and you pay only for the server. OpenProject sells Enterprise plans that add more features and support on top; everything this template sets up works without one.",
    },
    {
      q: "Why does OpenProject ask me to sign in as admin/admin?",
      a: "That's OpenProject's own first run: its setup creates an `admin` account with the password `admin` and makes whoever signs in with it pick a new password before doing anything else. Until someone does, anyone with the address could, so sign in and change it right after the first deploy.",
    },
    {
      q: "Who can open my OpenProject?",
      a: "Anyone with the address reaches OpenProject's sign-in page. OpenProject keeps its own accounts, roles and API keys, so there's no Ployz login in front of it. Projects aren't public by default. Anyone can ask for an account from the sign-in page, but it stays locked until an admin activates it under **Administration** → **Users**; to turn that off, pick **Disabled** under **Administration** → **Authentication** → **Registration**.",
    },
    {
      q: "Where does OpenProject keep my data?",
      a: "Projects, work packages, users and settings live in the PostgreSQL service. Attachments go to the bucket in the S3 store. Memcached is only a cache. The openproject and worker services keep nothing on disk, so they can move between Servers or run more than one copy.",
    },
    {
      q: "Why do the S3 store and Hocuspocus have public addresses?",
      a: "OpenProject sends your browser to a short-lived signed link to download an attachment straight from S3, so the S3 store has to be reachable from outside. Every request still needs the store's generated keys or a signed link. Hocuspocus is the server that keeps a document in sync while several people edit it; browsers connect to it over a WebSocket, and it accepts only tokens OpenProject signed.",
    },
    {
      q: "Why don't invitation and password-reset emails arrive?",
      a: "The template doesn't set up email, so OpenProject can't send any, even when it says an email is on its way, and it logs no reset links. Add your SMTP server under **Administration** → **Emails and notifications** → **Email notifications** with **SMTP** as the delivery method and send a test email. Until then, add people under **Administration** → **Users** → **+ User** and set a password on their page, which OpenProject makes them change when they first sign in.",
    },
    {
      q: "How do I update OpenProject?",
      a: "The template follows OpenProject 18, so each deploy picks up its latest 18.x release. Before the openproject service starts, the deploy runs OpenProject's migrations and seeding, so the database is always ready for the new version. A move to OpenProject 19 comes with a new template version.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["gitea", "mattermost", "nextcloud"],
};

import { group, hex, memcached, postgres, ref, seaweedfs, secret, service, template, type EnvInput } from "../../src/helpers.ts";

const version = 1;
const image = "openproject/openproject:18-slim";
const db = postgres("postgres", { database: "openproject" });
const cache = memcached("memcached");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "openproject", public: true });

const shared: Record<string, EnvInput> = {
  OPENPROJECT_HTTPS: "true",
  OPENPROJECT_HOST__NAME: ref("openproject", "PLOYZ_PUBLIC_DOMAIN"),
  OPENPROJECT_DEFAULT__LANGUAGE: "en",
  DATABASE_URL: db.env.DATABASE_URL,
  OPENPROJECT_RAILS__CACHE__STORE: "memcache",
  OPENPROJECT_CACHE__MEMCACHE__SERVER: `${cache.env.MEMCACHED_HOST}:${cache.env.MEMCACHED_PORT}`,
  OPENPROJECT_ATTACHMENTS__STORAGE: "fog",
  OPENPROJECT_DIRECT__UPLOADS: "false",
  OPENPROJECT_FOG_DIRECTORY: "openproject",
  OPENPROJECT_FOG_CREDENTIALS_PROVIDER: "AWS",
  OPENPROJECT_FOG_CREDENTIALS_AWS__ACCESS__KEY__ID: s3.env.S3_ACCESS_KEY_ID,
  OPENPROJECT_FOG_CREDENTIALS_AWS__SECRET__ACCESS__KEY: s3.env.S3_SECRET_ACCESS_KEY,
  OPENPROJECT_FOG_CREDENTIALS_REGION: s3.env.S3_REGION,
  OPENPROJECT_FOG_CREDENTIALS_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
  OPENPROJECT_FOG_CREDENTIALS_PATH__STYLE: "true",
  OPENPROJECT_COLLABORATIVE__EDITING__HOCUSPOCUS__URL: `wss://${ref("hocuspocus", "PLOYZ_PUBLIC_DOMAIN")}`,
};

const app = service("openproject", {
  image,
  template: { id: "openproject", version },
  startCommand: ["./docker/prod/web"],
  preDeployCommand: ["./docker/prod/seeder"],
  preDeployTimeout: 1800,
  healthcheck: { path: "/health_checks/default", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    SECRET_KEY_BASE: { value: hex(64), exported: true },
    OPENPROJECT_COLLABORATIVE__EDITING__HOCUSPOCUS__SECRET: { value: secret(48), exported: true },
    OPENPROJECT_ADDITIONAL__HOST__NAMES: "${{ PLOYZ_PRIVATE_DOMAIN }}",
    ...shared,
  },
});

const worker = service("worker", {
  image,
  startCommand: ["./docker/prod/worker"],
  healthcheck: { path: "/status/connected", port: 7001, timeoutSeconds: 300 },
  after: ["openproject"],
  env: {
    GOOD_JOB_PROBE_PORT: "7001",
    SECRET_KEY_BASE: ref("openproject", "SECRET_KEY_BASE"),
    OPENPROJECT_COLLABORATIVE__EDITING__HOCUSPOCUS__SECRET: ref("openproject", "OPENPROJECT_COLLABORATIVE__EDITING__HOCUSPOCUS__SECRET"),
    ...shared,
  },
});

const hocuspocus = service("hocuspocus", {
  image: "openproject/hocuspocus:18",
  healthcheck: { path: "/", port: 1234, timeoutSeconds: 120 },
  public: { port: 1234 },
  env: {
    SECRET: ref("openproject", "OPENPROJECT_COLLABORATIVE__EDITING__HOCUSPOCUS__SECRET"),
    OPENPROJECT_URL: `http://${ref("openproject", "PLOYZ_PRIVATE_DOMAIN")}:8080`,
    OPENPROJECT_HTTPS: "true",
  },
});

export default template({
  id: "openproject",
  version,
  requires: ["healthcheck_port"],
  appVersion: "18",
  name: "OpenProject",
  description: "Open-source project management with work packages, Gantt charts, boards and time tracking, on PostgreSQL with attachments in S3.",
  category: "productivity",
  icon: "openproject",
  services: [app, worker, hocuspocus, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("OpenProject", ["openproject", "worker", "hocuspocus", "postgres", "memcached", "s3"])],
});
