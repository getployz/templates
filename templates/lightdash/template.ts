import { group, hex, postgres, ref, seaweedfs, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "lightdash/lightdash:3.553.9";

const db = postgres("postgres", { database: "lightdash" });
const s3 = seaweedfs("s3", { buckets: "lightdash" });

const browser = service("browser", {
  image: "ghcr.io/browserless/chromium:v2.66.0",
  healthcheck: { command: 'curl -fsS -o /dev/null -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3000/active', timeoutSeconds: 120 },
  env: {
    TOKEN: { value: hex(24), exported: true },
    PORT: "3000",
    CONCURRENT: "5",
    QUEUED: "10",
    TIMEOUT: "180000",
    DEBUG: "browserless*,-**:trace,-**:verbose",
  },
});

/** What the web app and the scheduler both read. Lightdash streams files from S3 itself, so the store stays private. */
const shared: Record<string, EnvInput> = {
  PGHOST: db.env.PGHOST,
  PGPORT: db.env.PGPORT,
  PGUSER: db.env.PGUSER,
  PGPASSWORD: db.env.PGPASSWORD,
  PGDATABASE: db.env.PGDATABASE,
  SECURE_COOKIES: "true",
  TRUST_PROXY: "true",
  LIGHTDASH_INSTALL_TYPE: "docker_image",
  S3_ENDPOINT: s3.env.S3_ENDPOINT,
  S3_REGION: s3.env.S3_REGION,
  S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  S3_BUCKET: "lightdash",
  S3_FORCE_PATH_STYLE: "true",
  PERSISTENT_DOWNLOAD_URLS_ENABLED: "true",
  RUDDERSTACK_ANALYTICS_DISABLED: "true",
  HEADLESS_BROWSER_HOST: "${{ browser.PLOYZ_PRIVATE_DOMAIN }}",
  HEADLESS_BROWSER_PORT: "3000",
  HEADLESS_BROWSER_TOKEN: ref("browser", "TOKEN"),
};

const app = service("lightdash", {
  image,
  template: { id: "lightdash", version },
  healthcheck: { path: "/api/v1/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    ...shared,
    LIGHTDASH_SECRET: { value: hex(32), exported: true },
    SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    INTERNAL_LIGHTDASH_HOST: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080",
    SCHEDULER_ENABLED: "false",
  },
});

const scheduler = service("scheduler", {
  image,
  startCommand: ["node", "dist/scheduler.js"],
  healthcheck: { path: "/api/v1/health", port: 8081, timeoutSeconds: 300 },
  env: {
    ...shared,
    PORT: "8081",
    LIGHTDASH_SECRET: ref("lightdash", "LIGHTDASH_SECRET"),
    SITE_URL: `https://${ref("lightdash", "PLOYZ_PUBLIC_DOMAIN")}`,
    INTERNAL_LIGHTDASH_HOST: `http://${ref("lightdash", "PLOYZ_PRIVATE_DOMAIN")}:8080`,
    SCHEDULER_ENABLED: "true",
  },
});

export default template({
  id: "lightdash",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.553",
  name: "Lightdash",
  description: "Open-source BI on your dbt project: explore models as tables, build charts and dashboards, and schedule deliveries, with PostgreSQL and S3 storage.",
  category: "analytics",
  icon: "lightdash",
  services: [app, scheduler, browser, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: [...db.configs, ...s3.configs],
  groups: [group("Lightdash", ["lightdash", "scheduler", "browser", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["lightdash", "dbt", "bi", "business intelligence", "dashboards", "semantic layer", "analytics", "looker alternative"],
  website: "https://www.lightdash.com",
  repository: "https://github.com/lightdash/lightdash",
  docs: "https://docs.lightdash.com/self-host/self-host-lightdash",
  author: "getployz",
  primaryKeyword: "lightdash self hosted",
  secondaryKeywords: [
    "self host lightdash",
    "lightdash docker",
    "dbt bi tool",
    "open source looker alternative",
    "deploy lightdash",
  ],
  title: "Self-host Lightdash, open-source BI on your dbt project",
  summary: "Run Lightdash on a server you rent: turn your dbt models into tables anyone can explore, build charts and dashboards, and schedule deliveries.",
  about:
    "Lightdash is an open-source business intelligence tool built on dbt. It reads your dbt project, turns each model into a table people can explore, and uses the dimensions and metrics you define in your dbt YAML as its semantic layer, so the numbers in charts match the ones your data team already tests. People pick fields and filters to build charts without writing SQL, arrange them into dashboards, and schedule them to email or Slack.\n\nIt suits a team that already models its data in dbt and wants a Looker-style tool without per-seat pricing. This template runs the Lightdash web app and its scheduler worker on PostgreSQL, keeps query results and exports in an S3 store, and runs a headless Chromium for chart images in scheduled deliveries and exports. None of the Lightdash services keeps a volume. Lightdash publishes its image for x86 (amd64) only, so it needs an x86 Server, not an Arm one.",
  replaces: [
    {
      name: "Lightdash Cloud Pro",
      url: "https://www.lightdash.com/pricing",
      price: "from $3,000 a month",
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
    "Open your Lightdash address, shown on the lightdash service in the dashboard, once the deploy finishes.",
    "Lightdash opens on its sign-up form. The first account you create becomes the admin of your organization, so create it before you share the address, then name your organization.",
    "Pick your warehouse and enter its connection details, then choose **Test & save**.",
    "Under **Connect your repo**, pick GitHub, GitLab, Bitbucket or Azure DevOps (for GitHub, choose **Personal Access Token**), and enter a token that can read your dbt project's repository, then the repository, branch and the folder holding `dbt_project.yml`. Choose **Connect repo**, and Lightdash compiles the project.",
    "Choose **New** → **Chart** and pick one of your dbt models. Pick a metric and a dimension, select **Run query**, then **Save chart** and add it to a dashboard.",
  ],
  faqs: [
    {
      q: "Is self-hosted Lightdash free?",
      a: "Yes. Lightdash is open source under the MIT license, with no limit on users, projects or dashboards; you pay only for the server. A few features, such as AI agents, custom roles, SCIM and embedding, are in Lightdash's enterprise edition, which needs a license key from Lightdash.",
    },
    {
      q: "Who can sign in to Lightdash?",
      a: "People with a Lightdash account. The address is public, and the first account created there becomes the organization's admin, so create yours right after the deploy. After that, nobody can join without an invite: add people under **Settings** → **Users & groups**, which gives you an invite link to send them, and pick their role.",
    },
    {
      q: "Which Server does Lightdash need?",
      a: "An x86 (amd64) Server with at least 4 GB of memory. Lightdash publishes its image for x86 only, so it doesn't start on Arm Servers such as Hetzner's CAX line.",
    },
    {
      q: "Does Lightdash need dbt?",
      a: "Lightdash reads a dbt project to know your tables, dimensions and metrics, but it doesn't run your models. Keep the project in GitHub, GitLab, Bitbucket or Azure DevOps and connect it with a personal access token (signing in with GitHub needs a GitHub App of your own); Lightdash pulls it and compiles it with its built-in dbt, and **Refresh dbt** picks up new commits. Your warehouse still needs the tables your models build, from your own `dbt run`. Lightdash can also query your warehouse from **SQL Runner** without any dbt.",
    },
    {
      q: "Which warehouses can Lightdash query?",
      a: "PostgreSQL, Snowflake, BigQuery, Databricks, Redshift, Trino, ClickHouse, DuckDB and Athena. Lightdash connects to the warehouse from your Server, so a database in the same Ployz project is reachable by its private address, and a database elsewhere must accept connections from your Server. For a PostgreSQL service in Ployz, set **SSL mode** to **no-verify** under **Advanced configuration options**, because its certificate is self-signed.",
    },
    {
      q: "Where does Lightdash keep my data?",
      a: "Accounts, projects, charts, dashboards and the compiled dbt project live in the PostgreSQL service. Query results, CSV and image exports and scheduled-delivery files go to the S3 store, which stays private: Lightdash streams downloads to people itself. The lightdash and lightdash-scheduler services keep nothing on disk, and your warehouse data stays in your warehouse.",
    },
    {
      q: "Why don't invite and password-reset emails arrive?",
      a: "The template doesn't set up email, so Lightdash sends none: **Forgot your password?** sends no link, and inviting someone gives you an invite link to send them yourself. It writes no reset links to its logs. To send email, and scheduled deliveries by email, add `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `EMAIL_SMTP_SENDER_EMAIL` and `EMAIL_SMTP_SENDER_NAME` on both the lightdash and lightdash-scheduler services, then deploy. Lightdash uses TLS from the start unless `EMAIL_SMTP_SECURE=false`, so set that too when your server uses STARTTLS on port 587.",
    },
    {
      q: "What does the scheduler service do?",
      a: "It runs Lightdash's background jobs: compiling your dbt project when you connect or refresh it, scheduled deliveries and alerts, and exports. It sends charts as images through the browser service, a headless Chromium only Lightdash can reach. The lightdash and lightdash-scheduler services keep no volume, so you can add replicas of either from the dashboard.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  pairsWith: ["postgres", "clickhouse", "superset", "metabase"],
};
