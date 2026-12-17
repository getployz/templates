import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["nocobase", "no-code", "low-code", "internal-tools", "crm", "postgres"],
  website: "https://www.nocobase.com",
  repository: "https://github.com/nocobase/nocobase",
  docs: "https://docs.nocobase.com/get-started/installation/docker",
  author: "getployz",
  primaryKeyword: "nocobase self hosted",
  secondaryKeywords: [
    "self host nocobase",
    "nocobase docker",
    "nocobase postgres",
    "self hosted no-code platform",
    "self hosted crm builder",
  ],
  title: "Self-host NocoBase, the plugin-based no-code platform",
  summary: "Run NocoBase on PostgreSQL on a server you rent: model data as collections, build pages from table and form blocks, and add workflows, with no per-seat price.",
  about: "NocoBase is a no-code platform for building business systems such as CRMs, ticketing and inventory apps. You model your data as collections with typed fields and relations, then build pages from blocks such as tables, forms, kanbans, calendars and charts, set who may see and edit what with roles, and automate steps with workflows. Almost every feature is a plugin you can turn on or off.\n\nThis template runs NocoBase's community image with PostgreSQL for its data and a volume for uploads and plugins. You choose the admin's email and password when you install, so the first sign-in is yours.",
  replaces: [
    {
      name: "Airtable Team",
      url: "https://airtable.com/pricing",
      price: "$20 per seat a month, billed annually",
    },
    {
      name: "Retool Team",
      url: "https://retool.com/pricing",
      price: "$10 per builder and $5 per end user a month, billed annually",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your NocoBase address, shown on the nocobase service in the Ployz dashboard, once the deploy finishes.",
    "Sign in with the admin email and password you chose when you installed the template.",
    "Choose the gear icon → **Data sources** → **Configure** on **Main** → **Create collection** → **General collection**, name it, then choose **Configure fields** → **Add field** to add fields such as **Single line text** and **Number**.",
    "Turn on **UI Editor** with the brush icon at the top right, then choose **Add menu item** → **Modern page (v2)** and name it. On the page, choose **Add block** → **Table** → your collection, tick its fields under **Fields**, and add the **Add new** action under **Actions**.",
    "Choose **Add new**, add a form with **Add block** → **Form (Add new)** → **Current collection**, tick its fields and add **Submit** under **Actions**. Then fill it in and submit to add your first rows.",
  ],
  faqs: [
    {
      q: "Is self-hosted NocoBase free?",
      a: "The Community edition is free to self-host, for commercial use too, with no limit on users or apps. Some plugins, such as external data sources and other commercial plugins from NocoBase's store, need a paid license. Read the [license](https://github.com/nocobase/nocobase/blob/main/LICENSE.txt) before you offer NocoBase to others as a hosted no-code service.",
    },
    {
      q: "Who can open my NocoBase?",
      a: "Anyone with the address reaches NocoBase's sign-in page. NocoBase keeps its own accounts, roles and API keys, so there's no Ployz login in front of it. The admin account is the one you set at install. NocoBase's sign-in page also offers **Create an account**: a new account gets the Member role, which sees only the rows it created. To stop strangers signing up, choose the gear icon → **Authentication**, choose **Configure** on **basic** and turn off **Allow to sign up**, then add your team under **Users & Permissions**.",
    },
    {
      q: "Where does NocoBase keep my data?",
      a: "Collections, rows, pages, users and settings live in the PostgreSQL service. Uploaded files, plugins you add and logs are on the nocobase service's volume. The template generates `APP_KEY`, which signs sign-in tokens; changing it signs everyone out.",
    },
    {
      q: "Can I change the admin password later?",
      a: "Yes, from your avatar → **Change password** in NocoBase. The email and password you entered at install are only read when NocoBase first sets up its database, so changing them in the dashboard afterwards does nothing.",
    },
    {
      q: "Does NocoBase send email?",
      a: "Not until you set it up. **Forgot password** is off on the sign-in page by default, so a user who forgets a password asks an admin to set a new one under **Users & Permissions**. To send mail, add an email channel with your SMTP server under the gear icon → **Notification manager**, then turn on **Enable forget password** in **Authentication** → **basic**.",
    },
    {
      q: "Can NocoBase connect to my existing database?",
      a: "NocoBase's main data source is the PostgreSQL service in this template. Connecting another PostgreSQL, MySQL or MariaDB database as an external data source is a commercial plugin.",
    },
    {
      q: "How do updates work?",
      a: "The template follows NocoBase's 2.2 line, so a deploy picks up its latest 2.2 release, and NocoBase migrates its database when it starts.",
    },
  ],
  license: "LicenseRef-NocoBase",
  licenseNote: "NocoBase is source-available under the NocoBase License: Apache 2.0 with added terms that keep NocoBase's name and links in the interface and forbid offering it as a public no-code, low-code or AI platform service, so it isn't OSI open source.",
  verified: "2026-12-17",
  pairsWith: ["nocodb", "baserow", "postgres"],
};

import { group, hex, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "nocobase", settings: { wal_level: "logical" } });

const app = service("nocobase", {
  image: "nocobase/nocobase:2.2",
  template: { id: "nocobase", version },
  healthcheck: { path: "/api/__health_check", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    APP_KEY: hex(32),
    DB_DIALECT: "postgres",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_DATABASE: db.env.PGDATABASE,
    DB_USER: db.env.PGUSER,
    DB_PASSWORD: db.env.PGPASSWORD,
    INIT_ROOT_EMAIL: inputRef("ADMIN_EMAIL"),
    INIT_ROOT_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "nocobase",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.2",
  name: "NocoBase",
  description: "A plugin-based no-code platform for business apps: collections, pages built from table and form blocks, roles and workflows, on PostgreSQL.",
  category: "productivity",
  icon: "nocobase",
  inputs: [
    input.string("ADMIN_EMAIL", { label: "Admin email", hint: "You sign in to NocoBase with this email.", required: true, format: "email" }),
    input.secret("ADMIN_PASSWORD", { label: "Admin password", hint: "At least 8 characters. You can change it in NocoBase later.", minLength: 8 }),
  ],
  services: [app, db.service],
  volumes: [volume("nocobase-storage", [{ service: "nocobase", path: "/app/nocobase/storage" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("NocoBase", ["nocobase", "postgres"])],
});
