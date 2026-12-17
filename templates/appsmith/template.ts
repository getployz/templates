import { group, hex, mongodb, redis, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * Appsmith Community Edition stores its data in MongoDB, which it needs as a replica set; its PostgreSQL mode is
 * Business Edition only. Its Java server, real-time server and Caddy run inside the one image. The volume keeps the
 * settings Appsmith's Admin Settings page writes to docker.env, Git-connected apps' repositories, logs, and the
 * embedded PostgreSQL that holds Appsmith's sample data.
 */
const db = mongodb("mongodb", { replicaSet: true });
const cache = redis("redis");

const app = service("appsmith", {
  image: "appsmith/appsmith-ce:v2.8.1",
  template: { id: "appsmith", version },
  healthcheck: { path: "/api/v1/health", timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    APPSMITH_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APPSMITH_DB_URL: `${db.env.MONGO_URL}/appsmith?directConnection=true&authSource=admin`,
    APPSMITH_REDIS_URL: cache.env.REDIS_URL,
    APPSMITH_ENCRYPTION_PASSWORD: hex(32),
    APPSMITH_ENCRYPTION_SALT: hex(32),
  },
});

export default template({
  id: "appsmith",
  version,
  appVersion: "2.8",
  name: "Appsmith",
  description: "An open source low-code builder for internal tools, admin panels and dashboards on your databases and APIs, on MongoDB and Redis.",
  category: "development",
  icon: "appsmith",
  services: [app, db.service, cache.service],
  volumes: [volume("stacks", [{ service: "appsmith", path: "/appsmith-stacks" }], { sizeGb: 5 }), ...db.volumes, ...cache.volumes],
  groups: [group("Appsmith", ["appsmith", "mongodb", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["appsmith", "low-code", "internal-tools", "retool-alternative", "admin-panel", "dashboard", "mongodb", "redis"],
  website: "https://www.appsmith.com",
  repository: "https://github.com/appsmithorg/appsmith",
  docs: "https://docs.appsmith.com",
  author: "getployz",
  primaryKeyword: "appsmith self hosted",
  secondaryKeywords: [
    "self host appsmith",
    "appsmith docker",
    "appsmith community edition",
    "open source retool alternative",
    "internal tool builder self hosted",
  ],
  title: "Self-host Appsmith, the open source Retool alternative",
  summary: "Run Appsmith Community Edition with MongoDB and Redis on a server you rent: build internal tools on your databases and APIs, with no per-user price.",
  about: "Appsmith is an open source low-code builder for internal tools. You drag tables, forms, charts and buttons onto a canvas, connect them to queries on PostgreSQL, MySQL, MongoDB, REST and GraphQL APIs and more, and glue them together with JavaScript. Then you share the app with your team, or publicly.\n\nIt suits teams who want admin panels, support consoles and dashboards on their own data without paying Retool per user. This template runs the Community Edition with its data in MongoDB and its sessions and cache in Redis. The first person to sign up becomes the instance's admin.",
  replaces: [
    {
      name: "Appsmith Business",
      url: "https://www.appsmith.com/pricing",
      price: "$15 per user a month",
    },
    {
      name: "Retool Team",
      url: "https://retool.com/pricing",
      price: "$10 per builder a month, billed yearly, plus $5 per end user",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Appsmith address, shown on the appsmith service in the Ployz dashboard, once the deploy finishes. The first start takes a few minutes.",
    "Appsmith opens on its welcome form. Enter your name, email and a password, answer its two questions about how you'll use it, and continue. The first account becomes the instance's admin, so do it right after the deploy. Appsmith opens with an app it made for you, **My first application**.",
    "Until you turn it off, anyone with the address can sign up. Choose **Admin settings** (the gear at the top right) → **Authentication** → **Form login** → **Edit**, turn off **Allow all users to signup** and choose **Save Changes**.",
    "To build on a PostgreSQL database, choose **Create** → **Database** → **PostgreSQL** in the Ployz dashboard. Before you deploy it, open its **Variables**, delete `POSTGRES_PASSWORD` and add it again as Sealed and Exported with a password you choose and keep, then deploy. Ployz never shows a database's generated password, and Appsmith needs you to type it.",
    "In your app, choose **Data** (the database icon at the bottom left) → **Bring your data** → **PostgreSQL**. Enter the database's name from the Ployz dashboard (such as `postgres`) as the host, `5432` as the port, `ployz` as the database, `postgres` as the user and your password, choose **Test configuration**, then **Save**.",
    "Choose **New query**, write a query such as `SELECT * FROM my_table LIMIT 10` and choose **Run**. Choose **Display on UI** → **Table**, then **Deploy** to open the app as your users see it.",
  ],
  faqs: [
    {
      q: "Who can open my Appsmith?",
      a: "Anyone with the address reaches Appsmith's sign-in page. Appsmith keeps its own accounts, so there's no Ployz login in front of it: apps you make public must open for people without an account. Open sign-up is on until you turn it off under **Admin settings** → **Authentication** → **Form login**. Each new account gets its own workspace, and its queries run from inside your Servers' private network, so turn sign-up off and invite your team instead.",
    },
    {
      q: "How do I add my team without email?",
      a: "Choose **Share** on your workspace, enter their email, pick a role and choose **Invite**. With no email set up, Appsmith sends nothing, so choose **Admin settings** → **Account recovery** → **Generate link**, enter their email and your own password, and send them the link. It works once and expires after 15 minutes. They set a password and sign in. Use the same link for someone who forgot their password.",
    },
    {
      q: "Where does Appsmith keep my data?",
      a: "Apps, pages, queries, datasources and users live in the MongoDB service, and Redis holds sessions and cache. The template generates the keys Appsmith encrypts datasource passwords with, `APPSMITH_ENCRYPTION_PASSWORD` and `APPSMITH_ENCRYPTION_SALT`; keep both, or saved datasource passwords can't be read. The appsmith volume holds settings you change under **Admin settings**, the repositories of apps you connect to Git, logs, and the sample database Appsmith's templates use.",
    },
    {
      q: "Can Appsmith connect to a database in my Ployz project?",
      a: "Yes. Use the database service's private address, shown on the service in the dashboard, as the host, with its port, database, user and password. Appsmith reaches it over your Servers' private network, so the database needs no public address. A database's generated password is Sealed and never shown, so set your own `POSTGRES_PASSWORD` before its first deploy, as in the steps above. Changing it later doesn't change the password of a database that has already started, so for one that's already running, add a new database with your own password.",
    },
    {
      q: "Does Appsmith send email?",
      a: "Not until you set up SMTP under **Admin settings** → **Email**. Until then, invitations and password-reset emails aren't sent, and **Forgot password** says to ask your administrator. Hand out links from **Admin settings** → **Account recovery** instead.",
    },
    {
      q: "Is self-hosted Appsmith free?",
      a: "Yes. The Community Edition is open source under the Apache 2.0 license, with no limit on users or apps when you host it yourself, and it includes sign-in with Google and GitHub. Custom roles, audit logs and branding need Appsmith's paid Business edition, and SSO with SAML or OIDC its Enterprise edition. Your hosting provider bills you for the server.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["postgres", "nocodb", "n8n"],
};
