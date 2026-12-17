import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["postgres", "postgresql", "sql", "database"],
  website: "https://www.postgresql.org",
  repository: "https://github.com/postgres/postgres",
  docs: "https://www.postgresql.org/docs/",
  author: "getployz",
  primaryKeyword: "postgres hosting",
  secondaryKeywords: [
    "host postgres",
    "postgresql hosting",
    "postgres docker",
    "self hosted postgres",
    "deploy postgres",
  ],
  title: "Host PostgreSQL on your own server",
  summary: "Run PostgreSQL 18, 17, 16 or 15 on a server you rent, with SSL, a generated password and connection variables your app reads. No per-database bill.",
  about: "PostgreSQL is the open-source relational database most web apps run on, from Rails and Django to Next.js and Laravel.\n\nHosting it yourself suits you once a managed database costs more than the server it could share with your app. This template runs PostgreSQL 18 by default, or any older major version upstream still supports, with SSL on, a generated password and its data on a volume. It has no public address, so only your own services can reach it.",
  replaces: [
    {
      name: "Supabase Pro",
      url: "https://supabase.com/pricing",
      price: "$25 a month",
    },
    {
      name: "DigitalOcean Managed PostgreSQL",
      url: "https://www.digitalocean.com/pricing/managed-databases",
      price: "$15.15 a month for 1 GiB memory",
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
    "In the app that uses it, add a variable such as `DATABASE_URL` with the value `${{ postgres.DATABASE_URL }}`. `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts the database first.",
    "To reach it from your laptop, run `ployz service port-forward postgres 5432:5432`.",
  ],
  faqs: [
    {
      q: "How does my app connect to PostgreSQL?",
      a: "Give your app a variable whose value is `${{ postgres.DATABASE_URL }}`. It points at the database's private address, so the connection stays on your servers.",
    },
    {
      q: "Can I reach the database from the internet?",
      a: "No. It has no public address. Your services reach it over the private network, and you reach it from your laptop with `ployz service port-forward`.",
    },
    {
      q: "How do I back up PostgreSQL?",
      a: "Dump it with `ployz exec -T postgres -- pg_dump --format=custom > postgres.dump` and keep the file off your servers. [Back up a database](/docs/services/databases#back-up-a-database) has the steps.",
    },
    {
      q: "What is the database called?",
      a: "It starts with a database named `ployz` and the user `postgres`. `PGDATABASE` and `PGUSER` hold both.",
    },
    {
      q: "Can I move to another version of PostgreSQL later?",
      a: "Pick the version when you install; the newest one is the default. Changing the version of a running database isn't a setting you flip: a newer major version can't open the old data directory until it's upgraded with pg_upgrade, and no version opens data a newer one wrote. Dump the data, install the version you want next to it, and restore the dump there.",
    },
  ],
  license: "PostgreSQL",
  verified: "2026-12-16",
  pairsWith: [
    "redis",
    "grafana",
    "n8n",
  ],
};

import { postgres, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("postgres", (version) => {
  const db = postgres("postgres", { version });
  return template({
    id: "postgres",
    version: 5,
    appVersion: version,
    name: "PostgreSQL",
    description: "A relational database for most web apps, with SSL on by default.",
    kind: "database",
    category: "database",
    icon: "postgres",
    services: [db.service],
    volumes: db.volumes,
  });
});
