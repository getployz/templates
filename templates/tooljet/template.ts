import { group, hex, postgres, redis, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * ToolJet creates its databases when it starts, but PostgREST must reach `tooljet_db`, the database behind ToolJet
 * Database, before ToolJet starts, so the helper creates it first.
 */
const db = postgres("postgres", { database: "tooljet", databases: ["tooljet_db"] });
const cache = redis("redis");
/** PostgREST serves ToolJet Database's tables to the ToolJet server, which signs each request with PostgREST's JWT secret. */
const postgrest = service("postgrest", {
  image: "postgrest/postgrest:v12.2.12",
  healthcheck: { path: "/ready", port: 3001, timeoutSeconds: 300 },
  env: {
    PGRST_DB_URI: `postgres://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/tooljet_db`,
    PGRST_JWT_SECRET: { value: hex(32), exported: true },
    PGRST_DB_PRE_CONFIG: "postgrest.pre_config",
    PGRST_SERVER_PORT: "3000",
    PGRST_ADMIN_SERVER_PORT: "3001",
  },
});

const app = service("tooljet", {
  image: "tooljet/tooljet-ce:v4.0.15-lts",
  template: { id: "tooljet", version },
  startCommand: ["npm", "run", "start:prod"],
  healthcheck: { path: "/api/health", timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    TOOLJET_HOST: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PORT: "3000",
    SERVE_CLIENT: "true",
    DEPLOYMENT_PLATFORM: "docker",
    LOCKBOX_MASTER_KEY: hex(32),
    SECRET_KEY_BASE: hex(64),
    MFA_MASTER_SECRET: hex(32),
    PG_HOST: db.env.PGHOST,
    PG_PORT: db.env.PGPORT,
    PG_USER: db.env.PGUSER,
    PG_PASS: db.env.PGPASSWORD,
    PG_DB: db.env.PGDATABASE,
    TOOLJET_DB: "tooljet_db",
    TOOLJET_DB_HOST: db.env.PGHOST,
    TOOLJET_DB_PORT: db.env.PGPORT,
    TOOLJET_DB_USER: db.env.PGUSER,
    TOOLJET_DB_PASS: db.env.PGPASSWORD,
    PGRST_HOST: `http://${ref("postgrest", "PLOYZ_PRIVATE_DOMAIN")}:3000`,
    PGRST_JWT_SECRET: ref("postgrest", "PGRST_JWT_SECRET"),
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
  },
});

export default template({
  id: "tooljet",
  version,
  requires: ["healthcheck_port"],
  appVersion: "4.0",
  name: "ToolJet",
  description: "A low-code builder for internal tools, with a drag-and-drop editor, 80+ data sources and its own PostgreSQL-backed database.",
  category: "development",
  icon: "tooljet",
  services: [app, postgrest, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  configs: db.configs,
  groups: [group("ToolJet", ["tooljet", "postgrest", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["tooljet", "low-code", "internal-tools", "retool-alternative", "admin-panel", "dashboard", "postgres", "redis"],
  website: "https://www.tooljet.com",
  repository: "https://github.com/ToolJet/ToolJet",
  docs: "https://docs.tooljet.com/docs/setup/docker",
  author: "getployz",
  primaryKeyword: "tooljet self hosted",
  secondaryKeywords: [
    "self host tooljet",
    "tooljet docker",
    "tooljet community edition",
    "open source retool alternative",
    "internal tool builder self hosted",
  ],
  title: "Self-host ToolJet, the low-code internal tool builder",
  summary: "Run ToolJet Community Edition on PostgreSQL and Redis on a server you rent: build admin panels and dashboards on your databases, APIs and its built-in database.",
  about: "ToolJet is a low-code builder for internal tools. You drag tables, forms, charts and buttons onto a canvas, connect them to queries on PostgreSQL, MySQL, MongoDB, REST and GraphQL APIs and dozens of other data sources, and add logic with JavaScript or Python. ToolJet Database gives you tables to store data without running a database of your own. When an app is ready, you release it to your team.\n\nThis template runs the **Community Edition**, the AGPL edition of ToolJet, with its apps, users and ToolJet Database in PostgreSQL, PostgREST serving ToolJet Database to the ToolJet server, and Redis for its cache and job queues. The tooljet service keeps nothing on disk. ToolJet keeps its own accounts: the first visit creates the admin. ToolJet publishes its image for x86 (amd64) only, so it needs an x86 Server, not an Arm one.",
  replaces: [
    {
      name: "ToolJet Cloud Pro",
      url: "https://www.tooljet.com/pricing",
      price: "$79 per builder a month, billed annually",
    },
    {
      name: "Retool Team",
      url: "https://retool.com/pricing",
      price: "$10 per builder a month, billed yearly, plus $5 per end user",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your ToolJet address, shown on the tooljet service in the Ployz dashboard, once the deploy finishes. The first start migrates the database and takes about two minutes.",
    "ToolJet opens on **Set up your admin account**. Enter your name, email and a password and choose **Sign up**, then name your workspace and choose **Continue**. Do it right after the deploy: whoever opens the address first becomes the admin. ToolJet opens an empty app, **My App**, in the editor.",
    "To store data in ToolJet itself, choose the **Database** icon on the left → **Create new table**, name it, add columns with **Add more columns**, and choose **Create**. Add rows with **Add new data**.",
    "In your app, choose **Queries** → **Add** → **ToolJet Database**, pick your table and **List rows**, and run it with the play button: the rows appear under **Preview**. On the query's **Settings** tab, turn on **Run this query on application load**.",
    "Choose **Components**, drag a **Data Table** onto the canvas, and replace its sample data with `{{queries.tooljetdb1.data}}`. The table shows your rows. Choose **Preview** to use the app as your users will.",
    "To add your team, choose the gear at the bottom left → **Workspace settings** → **Users** → **Add users**. Without email set up, ToolJet sends no invitation, so choose **Copy link** next to the new user and send it yourself.",
  ],
  faqs: [
    {
      q: "Who can open my ToolJet?",
      a: "Anyone with the address reaches ToolJet's sign-in page. ToolJet keeps its own accounts, so there's no Ployz login in front of it. The first visitor creates the admin account; after that, sign-up is closed and people join only by invitation from **Workspace settings** → **Users**.",
    },
    {
      q: "Which Server does ToolJet need?",
      a: "An x86 (amd64) Server with at least 4 GB of memory, as ToolJet recommends. ToolJet publishes its image for x86 only, so it doesn't start on Arm Servers such as Hetzner's CAX line.",
    },
    {
      q: "Where does ToolJet keep my data?",
      a: "Apps, queries, data source credentials, users and the tables of ToolJet Database all live in the PostgreSQL service: ToolJet's own data in the `tooljet` database and ToolJet Database in `tooljet_db`, which PostgREST serves to the ToolJet server. Redis holds ToolJet's cache and job queues. The tooljet service keeps nothing on disk. The template generates `LOCKBOX_MASTER_KEY`, which encrypts saved data source credentials, `SECRET_KEY_BASE`, which signs sessions, and `MFA_MASTER_SECRET`; keep them for the life of the install, or saved credentials can't be read.",
    },
    {
      q: "Can ToolJet connect to a database in my Ployz project?",
      a: "Yes. Add a data source with the database service's private address, shown on the service in the dashboard, as the host, with its port, database, user and password. ToolJet reaches it over your Servers' private network, so the database needs no public address. A database's generated password is Sealed and never shown, so before its first deploy replace its `POSTGRES_PASSWORD` (or the engine's password variable) on its **Variables** with a Sealed, Exported value you choose.",
    },
    {
      q: "Does ToolJet send email?",
      a: "Not until you set it up. Without SMTP, ToolJet sends no invitations or password-reset emails, and **Forgot password** sends nothing, so share invitation links with **Copy link** and keep your admin password safe. The Community Edition has no email settings page; it reads SMTP from the tooljet service's variables `SMTP_DOMAIN`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` (Sealed) and `DEFAULT_FROM_EMAIL`.",
    },
    {
      q: "Is self-hosted ToolJet free?",
      a: "Yes. The Community Edition is open source under the AGPL v3, with no limit on users or apps when you host it yourself. ToolJet's paid editions add more features and run from another image. Your hosting provider bills you for the server.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["postgres", "supabase", "n8n"],
};
