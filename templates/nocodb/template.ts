import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["nocodb", "airtable", "spreadsheet", "database", "no-code"],
  website: "https://nocodb.com",
  repository: "https://github.com/nocodb/nocodb",
  docs: "https://nocodb.com/docs/self-hosting",
  author: "getployz",
  primaryKeyword: "nocodb self hosted",
  secondaryKeywords: [
    "self host nocodb",
    "nocodb docker",
    "open source airtable alternative",
    "nocodb postgres",
  ],
  title: "Self-host NocoDB, the source-available Airtable alternative",
  summary: "Run NocoDB with PostgreSQL on a server you rent: spreadsheet-style tables, shared views and forms, and a REST API, with no per-seat price.",
  about: "NocoDB turns a database into a spreadsheet you can work in together. You build projects of tables with typed fields, look at them as grids, galleries, kanbans, calendars and forms, and share any view or form with a public link.\n\nIt suits a team that outgrew spreadsheets but doesn't want to pay Airtable per seat. This template runs NocoDB with PostgreSQL for its data and an https address for its shared links and REST API.",
  replaces: [
    {
      name: "Airtable Team",
      url: "https://airtable.com/pricing",
      price: "$20 per seat a month, billed annually",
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
    "Open your NocoDB address, shown on the service in the dashboard, as soon as the deploy finishes.",
    "Sign up. The first account becomes NocoDB's super admin, so create yours before you share the address.",
    "Choose **New project**, add a table, and type in your first rows.",
    "Choose **Share** → **Share to web** on a view or form to get a public link for people outside your team.",
  ],
  faqs: [
    {
      q: "Is self-hosted NocoDB free?",
      a: "Yes, for your own use. NocoDB is source-available under the Sustainable Use License, which lets you run it free for your own business or personal use; you pay only for the server. Read the [license](https://github.com/nocodb/nocodb/blob/develop/LICENSE.md) before you offer NocoDB to others as a paid service.",
    },
    {
      q: "Who can open my NocoDB?",
      a: "Anyone with the address reaches NocoDB's own sign-in. NocoDB keeps its own accounts: its free edition can't take your Ployz identity, shared views and forms must open for people without an account, and scripts and integrations call its REST API with their own API tokens. The first account to sign up becomes the super admin, so create yours right after the deploy. People who sign up later see none of your projects until you invite them.",
    },
    {
      q: "Where does NocoDB keep my data?",
      a: "Your projects, tables and rows live in the PostgreSQL service. Files you attach to rows are kept on the `nocodb-data` volume.",
    },
    {
      q: "Can I connect NocoDB to an existing database?",
      a: "Yes. Choose **Connect to DB** on a project's home page and give it your database's connection details. NocoDB then shows its tables as sheets you can edit.",
    },
  ],
  verified: "2026-12-10",
  pairsWith: [
    "n8n",
    "metabase",
    "postgres",
  ],
};

import { group, hex, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "nocodb" });

const app = service("nocodb", {
  image: "nocodb/nocodb:2026.11.0",
  template: { id: "nocodb", version: 1 },
  healthcheck: { path: "/api/v1/health", timeoutSeconds: 120 },
  public: {
    port: 8080,
    ownLogin: "NocoDB keeps its own accounts: its free edition can't trust a user header, shared views and forms (/nc/view/, /nc/form/) must open without a login, and API clients sign in with their own NocoDB tokens.",
  },
  env: {
    PORT: "8080",
    DATABASE_URL: db.env.DATABASE_URL,
    NC_AUTH_JWT_SECRET: hex(32),
    NC_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "nocodb",
  version: 1,
  requires: [],
  appVersion: "2026.11",
  name: "NocoDB",
  description: "A source-available Airtable alternative: spreadsheet-style tables, shared views and forms, backed by PostgreSQL.",
  category: "database",
  icon: "nocodb",
  services: [app, db.service],
  volumes: [
    volume("nocodb-data", [{ service: "nocodb", path: "/usr/app/data" }]),
    ...db.volumes,
  ],
  groups: [group("NocoDB", ["nocodb", "postgres"])],
});
