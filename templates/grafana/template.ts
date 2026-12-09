import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["grafana", "observability", "dashboards", "metrics"],
  website: "https://grafana.com",
  repository: "https://github.com/grafana/grafana",
  docs: "https://grafana.com/docs/grafana/latest/",
  author: "getployz",
  primaryKeyword: "self hosted grafana",
  secondaryKeywords: [
    "self host grafana",
    "grafana docker",
    "grafana hosting",
    "deploy grafana",
  ],
  title: "Self-host Grafana on your own server",
  summary: "Run Grafana OSS with PostgreSQL on a server you rent, with a generated admin password. Ployz is free on your own servers.",
  about: "Grafana turns metrics, logs and traces into dashboards and alerts. It reads from Prometheus, Loki, PostgreSQL, MySQL and many other data sources.\n\nSelf-hosting suits you if you want dashboards next to your own data without paying per series or per user. This template runs Grafana OSS, keeps its settings and dashboards in PostgreSQL, and generates a strong admin password.",
  replaces: [
    {
      name: "Grafana Cloud Pro",
      url: "https://grafana.com/pricing/",
      price: "From $19 a month plus usage",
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
    "Open your Grafana address, shown on the service in the dashboard.",
    "Sign in as `admin` with the password `admin`.",
    "Grafana asks you for a new password right away. Pick a strong one.",
    "Add a data source under **Connections**, then build or import a dashboard.",
  ],
  faqs: [
    {
      q: "What is the Grafana admin login?",
      a: "`admin` with the password `admin`, Grafana's own default. Grafana asks you to set a new password the first time you sign in.",
    },
    {
      q: "Can I change the admin username?",
      a: "Yes. Sign in, open your profile in Grafana, and change the username there.",
    },
    {
      q: "Can Grafana read a database in the same project?",
      a: "Yes. Add it as a data source using the database's private address, such as `postgres.internal`, and its user and password. It stays on your servers' private network.",
    },
    {
      q: "Is Grafana OSS free?",
      a: "Yes. Grafana OSS is open source under the AGPL-3.0 license, so you pay only for the server.",
    },
  ],
  license: "AGPL-3.0-only",
  pairsWith: [
    "postgres",
    "mysql",
    "n8n",
  ],
};

import { group, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "grafana" });

const app = service("grafana", {
  image: "grafana/grafana:13.0",
  template: { id: "grafana", version: 4 },
  healthcheck: { path: "/api/health", timeoutSeconds: 60 },
  public: { port: 3000 },
  env: {
    PORT: "3000",
    GF_SERVER_ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    GF_DATABASE_TYPE: "postgres",
    GF_DATABASE_HOST: `${db.env.PGHOST!}:${db.env.PGPORT!}`,
    GF_DATABASE_NAME: db.env.PGDATABASE!,
    GF_DATABASE_USER: db.env.PGUSER!,
    GF_DATABASE_PASSWORD: db.env.PGPASSWORD!,
  },
});

export default template({
  id: "grafana",
  version: 4,
  appVersion: "13.0",
  name: "Grafana",
  description: "Dashboards and alerts for your metrics and logs, backed by PostgreSQL.",
  category: "observability",
  icon: "grafana",
  services: [app, db.service],
  volumes: [
    volume("grafana-data", [{ service: "grafana", path: "/var/lib/grafana" }]),
    db.volume,
  ],
  groups: [group("Grafana", ["grafana", "postgres"])],
});
