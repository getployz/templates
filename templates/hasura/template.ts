import { group, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "hasura" });

const app = service("hasura", {
  image: "hasura/graphql-engine:v2.51.10-ce",
  template: { id: "hasura", version },
  healthcheck: { path: "/healthz", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    HASURA_GRAPHQL_DATABASE_URL: db.env.DATABASE_URL,
    HASURA_GRAPHQL_ADMIN_SECRET: inputRef("ADMIN_SECRET"),
    HASURA_GRAPHQL_ENABLE_CONSOLE: "true",
  },
});

export default template({
  id: "hasura",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.51",
  name: "Hasura GraphQL Engine",
  description: "An instant GraphQL API over your PostgreSQL tables, with role-based permissions, subscriptions and event triggers.",
  category: "development",
  icon: "hasura",
  inputs: [
    input.secret("ADMIN_SECRET", {
      label: "Admin secret",
      hint: "At least 16 characters, any letters, numbers or symbols. You type it to open the Hasura console, and admin tools send it as the x-hasura-admin-secret header, so save it in your password manager.",
      minLength: 16,
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Hasura", ["hasura", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["hasura", "graphql", "graphql api", "postgres", "api", "realtime", "backend"],
  website: "https://hasura.io",
  repository: "https://github.com/hasura/graphql-engine",
  docs: "https://hasura.io/docs/2.0/index/",
  author: "getployz",
  primaryKeyword: "hasura self hosted",
  secondaryKeywords: [
    "self host hasura",
    "hasura docker",
    "hasura graphql engine",
    "graphql api for postgres",
    "hasura postgres",
    "instant graphql api",
  ],
  title: "Self-host Hasura GraphQL Engine on your own server",
  summary: "Run Hasura GraphQL Engine with PostgreSQL on a server you rent: create tables in its console and query them at once over a GraphQL API.",
  about:
    "Hasura GraphQL Engine reads your PostgreSQL tables and serves a GraphQL API over them, with queries, mutations and live subscriptions, filtering, sorting, pagination and aggregates. You add tables and relationships in its web console, and permissions per role decide which rows and columns each user can read or change. Event triggers call a webhook when rows change, and actions and remote schemas join your own APIs into the same graph.\n\nThis template runs the open-source GraphQL Engine v2 with its console, and a PostgreSQL database that it serves and keeps its own settings in. The console and the API are protected by an admin secret you choose at install, and your apps sign in with JWTs or webhooks you set up.",
  replaces: [
    {
      name: "Hasura DDN",
      url: "https://hasura.io/pricing",
      price: "From $5 per active model a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "Hasura and its PostgreSQL use about 400 MB of memory between them. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Hasura address, shown on the hasura service in the dashboard, and enter the admin secret you chose at install to open the console.",
    "Under **Data**, open the **default** database and choose **New Table**. Pick the **public** schema, add a few columns and choose **Add Table**, then add rows under **Insert Row**.",
    "Under **API**, tick the table and its columns in the **Explorer** and run the query. Your apps send the same query to your Hasura address plus `/v1/graphql`.",
    "Before an app calls Hasura without the admin secret, set up JWT or webhook sign-in and give each role its permissions under the table's **Permissions** tab.",
  ],
  faqs: [
    {
      q: "Is self-hosted Hasura free?",
      a: "Yes. This template runs Hasura's Community Edition image, which holds only the open-source GraphQL Engine v2 under the Apache 2.0 license, so you pay only for the server. Hasura's paid Enterprise Edition adds features such as caching, rate limits and SSO for the console.",
    },
    {
      q: "Who can use my Hasura API?",
      a: "Anyone who can show the admin secret, which acts as a full admin. Everyone else is refused until you set up sign-in. Set `HASURA_GRAPHQL_JWT_SECRET` so your auth provider's JWTs carry a role, or `HASURA_GRAPHQL_AUTH_HOOK` for a webhook, and add permissions for each role. `HASURA_GRAPHQL_UNAUTHORIZED_ROLE` serves anonymous requests under one role. Never put the admin secret in a browser or mobile app.",
    },
    {
      q: "Can Hasura use my existing database?",
      a: "Yes. Under **Data** → **Connect Database**, add a PostgreSQL connection string, or put it in a variable on the hasura service and connect it by name with **Environment Variable**. Hasura then serves those tables too. It also connects to other databases, such as SQL Server and BigQuery.",
    },
    {
      q: "Where does Hasura keep its settings?",
      a: "Your tables, relationships, permissions and event triggers are stored in the PostgreSQL service, in its `hdb_catalog` schema, so the hasura service itself keeps nothing on disk and a redeploy loses nothing. To keep them in Git too, export the metadata from **Settings** → **Metadata Actions**.",
    },
    {
      q: "Is this Hasura v2 or v3?",
      a: "v2, the GraphQL Engine with the console you open in the browser. Hasura's v3, also called DDN, is a different product that you build with its CLI; Hasura keeps releasing and supporting v2.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: [
    "postgres",
    "directus",
    "n8n",
  ],
};
