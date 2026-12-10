import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["metabase", "bi", "analytics", "dashboards", "sql"],
  website: "https://www.metabase.com",
  repository: "https://github.com/metabase/metabase",
  docs: "https://www.metabase.com/docs/latest/",
  author: "getployz",
  primaryKeyword: "metabase self hosted",
  secondaryKeywords: [
    "self host metabase",
    "metabase docker",
    "open source business intelligence",
    "metabase postgres",
  ],
  title: "Self-host Metabase business intelligence on your own server",
  summary: "Run Metabase with PostgreSQL on a server you rent: ask questions of your data, build dashboards and share them with a public link.",
  about: "Metabase lets anyone on your team ask questions of your data without writing SQL, then turn the answers into charts and dashboards. People who know SQL get a full editor too.\n\nIt suits a team that wants answers from its own databases without paying per user for a BI tool. This template runs the open-source edition with PostgreSQL for Metabase's own data, and comes with Metabase's Sample Database so you can build a dashboard before you connect yours.",
  replaces: [
    {
      name: "Metabase Cloud Starter",
      url: "https://www.metabase.com/pricing/",
      price: "$100 a month for 5 users, plus $6 per extra user",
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
    "Open your Metabase address, shown on the service in the dashboard, as soon as the deploy finishes.",
    "Fill in Metabase's welcome form to create your admin account before you share the address. You can skip adding a database and use the Sample Database for now.",
    "Choose **New** → **Question**, pick a table from the Sample Database, and save the chart to a dashboard.",
    "Add your own database under **Admin settings** → **Databases** to ask questions of your data.",
  ],
  faqs: [
    {
      q: "Is self-hosted Metabase free?",
      a: "Yes. The open-source edition is licensed under the AGPL, so you pay only for the server. Google Sign-In and LDAP are included; JWT and SAML SSO, row-level permissions and white-labeling need a paid Metabase plan.",
    },
    {
      q: "Who can open my Metabase?",
      a: "Anyone with the address reaches Metabase's own sign-in. Until you fill in the welcome form, whoever opens the address first can create the admin account, so do that right after the deploy. After that, only people you invite can sign in, and public links show just the questions and dashboards you share.",
    },
    {
      q: "How do I share a dashboard publicly?",
      a: "Save the question or dashboard, then choose **Share** → **Create a public link**. Anyone with the link sees it without signing in, and **Remove public link** takes it back.",
    },
    {
      q: "Where does Metabase keep its own data?",
      a: "Your questions, dashboards, users and saved database connections live in the PostgreSQL service. Metabase encrypts the saved connection details with a key the template generated for you.",
    },
  ],
  license: "AGPL-3.0",
  verified: "2026-12-10",
  pairsWith: [
    "postgres",
    "mysql",
    "nocodb",
  ],
};

import { group, hex, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "metabase" });

const app = service("metabase", {
  image: "metabase/metabase:v0.65.x",
  template: { id: "metabase", version: 1 },
  healthcheck: { path: "/api/health", timeoutSeconds: 300 },
  public: {
    port: 3000,
    ownLogin: "Metabase keeps its own accounts: its free edition can't trust a user header (JWT and SAML SSO are paid), and public links and embeds must reach it without a login.",
  },
  env: {
    MB_JETTY_PORT: "3000",
    MB_DB_TYPE: "postgres",
    MB_DB_HOST: db.env.PGHOST,
    MB_DB_PORT: db.env.PGPORT,
    MB_DB_DBNAME: db.env.PGDATABASE,
    MB_DB_USER: db.env.PGUSER,
    MB_DB_PASS: db.env.PGPASSWORD,
    MB_ENCRYPTION_SECRET_KEY: hex(32),
    MB_SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "metabase",
  version: 1,
  requires: [],
  appVersion: "0.65",
  name: "Metabase",
  description: "Business intelligence for everyone: questions, charts and dashboards over your data, backed by PostgreSQL.",
  category: "analytics",
  icon: "metabase",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Metabase", ["metabase", "postgres"])],
});
