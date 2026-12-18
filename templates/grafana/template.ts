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
  summary: "Run Grafana OSS with PostgreSQL on a server you rent, behind your Ployz login. Ployz is free on your own servers.",
  about: "Grafana turns metrics, logs and traces into dashboards and alerts. It reads from Prometheus, Loki, PostgreSQL, MySQL and many other data sources.\n\nSelf-hosting suits you if you want dashboards next to your own data without paying per series or per user. This template runs Grafana OSS, keeps its settings and dashboards in PostgreSQL, and puts it behind your Ployz login, so you sign in to Grafana with your Ployz account.",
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
    "Choose **Continue with Ployz** and sign in. Grafana opens already signed in as you.",
    "Add a data source under **Connections**, then build or import a dashboard.",
  ],
  faqs: [
    {
      q: "How do I sign in to Grafana?",
      a: "With your Ployz account. Grafana's address asks for your Ployz login, and Grafana then signs you in by your email. There is no Grafana password to set.",
    },
    {
      q: "Who can open my Grafana?",
      a: "On its public address, members of your Ployz organization. Each one gets their own Grafana user, with the Admin role in Grafana's main organization, the first time they open it. To let someone in, invite them to your Ployz organization. Grafana trusts the `X-WEBAUTH-USER` header it gets, so any other service in your project that calls Grafana's private address can act as any user. Run only services you trust next to it.",
    },
    {
      q: "Can I still use Grafana's API?",
      a: "Yes, from inside your project. Create a service account token in Grafana under **Administration** and call the API over Grafana's private address. Grafana's own password sign-in is turned off.",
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
  verified: "2026-12-11",
  pairsWith: [
    "prometheus",
    "loki",
    "postgres",
    "mysql",
    "n8n",
    "influxdb",
    "clickstack",
  ],
};

import { group, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "grafana" });

const app = service("grafana", {
  image: "grafana/grafana:13.0",
  template: { id: "grafana", version: 8 },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 60 },
  public: { port: 3000, login: { userHeader: "X-WEBAUTH-USER" } },
  env: {
    GF_SERVER_ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    GF_AUTH_PROXY_ENABLED: "true",
    GF_AUTH_PROXY_HEADER_NAME: "X-WEBAUTH-USER",
    GF_AUTH_PROXY_HEADER_PROPERTY: "email",
    GF_AUTH_PROXY_AUTO_SIGN_UP: "true",
    GF_USERS_AUTO_ASSIGN_ORG_ROLE: "Admin",
    GF_AUTH_DISABLE_LOGIN_FORM: "true",
    GF_AUTH_BASIC_ENABLED: "false",
    GF_DATABASE_TYPE: "postgres",
    GF_DATABASE_HOST: `${db.env.PGHOST}:${db.env.PGPORT}`,
    GF_DATABASE_NAME: db.env.PGDATABASE,
    GF_DATABASE_USER: db.env.PGUSER,
    GF_DATABASE_PASSWORD: db.env.PGPASSWORD,
  },
});

export default template({
  id: "grafana",
  version: 8,
  requires: ["login", "healthcheck_port"],
  appVersion: "13.0",
  name: "Grafana",
  description: "Dashboards and alerts for your metrics and logs, backed by PostgreSQL.",
  category: "observability",
  icon: "grafana",
  services: [app, db.service],
  volumes: [
    volume("grafana-data", [{ service: "grafana", path: "/var/lib/grafana" }]),
    ...db.volumes,
  ],
  groups: [group("Grafana", ["grafana", "postgres"])],
});
