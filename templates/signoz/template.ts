import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["signoz", "observability", "apm", "opentelemetry", "tracing", "logs", "metrics", "clickhouse"],
  website: "https://signoz.io",
  repository: "https://github.com/SigNoz/signoz",
  docs: "https://signoz.io/docs/",
  author: "getployz",
  primaryKeyword: "signoz self hosted",
  secondaryKeywords: [
    "self host signoz",
    "signoz docker",
    "signoz clickhouse",
    "opentelemetry backend self hosted",
    "datadog alternative",
    "open source apm",
  ],
  title: "Self-host SigNoz: OpenTelemetry traces, logs and metrics",
  summary: "Run SigNoz on ClickHouse on a server you rent: APM, distributed tracing, logs, metrics, dashboards and alerts for any OpenTelemetry app.",
  about: "SigNoz is an open-source observability platform built on OpenTelemetry. Your apps send traces, logs and metrics over OTLP, and SigNoz shows them in one place: service latency and error rates, flame graphs for each request, searchable logs linked to their traces, metrics dashboards, and alerts to Slack, email, PagerDuty or a webhook.\n\nIt's a self-hosted alternative to Datadog, New Relic and Grafana's LGTM stack, without per-host or per-GB pricing. This template runs SigNoz the way its own Docker install does, on the MIT-licensed community edition: the SigNoz server and UI, SigNoz's OpenTelemetry Collector as the ingester, ClickHouse for the telemetry, and SQLite for users, dashboards and alerts. You pick the admin email and password at install, and apps on your Servers send telemetry to the ingester over the private network.",
  replaces: [
    {
      name: "Datadog APM",
      url: "https://www.datadoghq.com/pricing/",
      price: "$31 per host a month",
    },
    {
      name: "New Relic",
      url: "https://newrelic.com/pricing",
      price: "$0.40 per GB over 100 GB a month",
    },
    {
      name: "SigNoz Cloud",
      url: "https://signoz.io/pricing/",
      price: "$49 a month",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. ClickHouse wants the memory headroom once traces and logs pile up.",
  },
  firstSteps: [
    "Open your SigNoz address, shown on the signoz service in the dashboard, once the deploy finishes. The first deploy creates SigNoz's ClickHouse tables before the ingester starts, which takes a few minutes.",
    "Sign in with the admin email and password you chose at install. Your workspace is already set up.",
    "Point an app in the same environment at the ingester: on the app's service, add the variable `OTEL_EXPORTER_OTLP_ENDPOINT` with the value `http://${{ signoz-ingester.PLOYZ_PRIVATE_DOMAIN }}:4318` (use the ingester's name as it shows on your canvas), set `OTEL_SERVICE_NAME` to the app's name, and deploy it.",
    "Use the app once. It shows under **Services** within a minute with its latency and error rate. Open it, then pick a request in **Traces** to see every step as a flame graph.",
  ],
  faqs: [
    {
      q: "Is self-hosted SigNoz free?",
      a: "Yes. This template runs the SigNoz community edition, open source under the MIT license, with no limit on hosts, users, services or data, so you pay only for the server. Single sign-on, custom roles and a few other features are only in SigNoz's enterprise edition and cloud.",
    },
    {
      q: "How do my apps send telemetry?",
      a: "Over OTLP to the ingester service on your Servers' private network: port 4318 for OTLP over HTTP, or 4317 for gRPC. Most OpenTelemetry SDKs and auto-instrumentation agents read `OTEL_EXPORTER_OTLP_ENDPOINT`, so on a service in the same environment, set it to `http://${{ signoz-ingester.PLOYZ_PRIVATE_DOMAIN }}:4318` and set `OTEL_SERVICE_NAME`. A `${{ }}` reference only reaches services in its own environment; for an app in another project or environment, copy the ingester's `PLOYZ_PRIVATE_DOMAIN` from its **Variables** tab and use `http://<that address>:4318` as a plain value. SigNoz's **Get Started** guides cover each language and framework; use the ingester address in place of the SigNoz Cloud endpoint and leave the ingestion key out.",
    },
    {
      q: "Can apps outside my Servers send data?",
      a: "Not out of the box. The ingester has no auth of its own, so the template keeps it on the private network, where every service on your Servers can reach it. To collect from somewhere else, run an OpenTelemetry Collector on your Servers with an authenticated public receiver that forwards to the ingester.",
    },
    {
      q: "SigNoz or Grafana with Loki, Tempo and Prometheus?",
      a: "SigNoz keeps traces, logs and metrics in one ClickHouse database with one UI and one query builder, so you jump from a slow request to its logs without wiring data sources together. Grafana's LGTM stack is four systems to run and connect, with more dashboards and plugins. Pick SigNoz for an all-in-one APM that works on day one.",
    },
    {
      q: "Who can open my SigNoz?",
      a: "Anyone with the address reaches SigNoz's own sign-in. The admin account comes from your install inputs, so there's no open sign-up page to race for, and everyone else needs an invite. SigNoz keeps its own accounts and API keys, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add teammates?",
      a: "Open **Settings** → **Members** → **Invite member** and enter their email and role. Without email set up, SigNoz doesn't send the invite, so open the member and choose **Copy Invite Link**, then send it to them yourself.",
    },
    {
      q: "How do I change the admin password?",
      a: "SigNoz manages the install admin from the signoz service's settings, not from its own UI. On the signoz service's **Variables**, delete `SIGNOZ_USER_ROOT_PASSWORD`, add it again as a Sealed variable with the new password (it has to meet the same rules as at install, or SigNoz won't start), and deploy; SigNoz applies it when it starts. The same works if you forget it. Other members can reset their passwords from a link an admin makes under **Settings** → **Members**.",
    },
    {
      q: "Does SigNoz send email?",
      a: "Not until you set it up; without it SigNoz sends nothing and writes no invite or reset links to its logs. For alert emails and invites, set `SIGNOZ_EMAILING_ENABLED` to `true`, plus `SIGNOZ_EMAILING_SMTP_ADDRESS` (such as `smtp.example.com:587`), `SIGNOZ_EMAILING_SMTP_FROM`, `SIGNOZ_EMAILING_SMTP_AUTH_USERNAME` and `SIGNOZ_EMAILING_SMTP_AUTH_PASSWORD` (Sealed) on the signoz service, and deploy.",
    },
    {
      q: "How long does SigNoz keep my data?",
      a: "15 days for traces and logs and one month for metrics. Change it under **Settings** → **Workspace** → **Retention controls**. ClickHouse holds the data on a 20 GB volume; grow the volume before you keep data longer.",
    },
    {
      q: "Where does SigNoz keep my data?",
      a: "Traces, logs and metrics are in ClickHouse. Users, dashboards, alerts, saved views and settings are in SQLite on the signoz service's small volume; the community edition doesn't run on PostgreSQL. The ingester keeps no volume, so you can add ingester replicas from the dashboard when traffic grows.",
    },
  ],
  verified: "2026-12-18",
  license: "MIT",
  pairsWith: ["uptime-kuma", "gatus", "sentry", "jaeger"],
};

import { clickhouse, config, group, input, inputRef, ref, service, template, volume } from "../../src/helpers.ts";

const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const version = 1;

const symbols = "~!@#$%^&*()_+`={}|\\[\\]\\\\:\"<>?,./-";
const allowed = `[a-zA-Z0-9${symbols}]*`;
const classes = ["[a-z]", "[A-Z]", "[0-9]", `[${symbols}]`];
const orders = (rest: string[]): string[][] =>
  rest.length === 0 ? [[]] : rest.flatMap((first, i) => orders(rest.filter((_, j) => j !== i)).map((tail) => [first, ...tail]));
const strongPassword = orders(classes)
  .map((order) => `${allowed}${order.join(allowed)}${allowed}`)
  .join("|");
const telemetry = clickhouse("clickhouse", {
  sizeGb: 20,
  configFile: file("clickhouse.xml"),
  env: { CLICKHOUSE_ALWAYS_RUN_INITDB_SCRIPTS: "1" },
});
const functions = config(
  "clickhouse-functions",
  [
    { name: "histogram-quantile.sh", content: file("histogram-quantile.sh") },
    { name: "histogram_quantile_function.xml", content: file("histogram_quantile_function.xml") },
  ],
  [{ service: "clickhouse", path: "/docker-entrypoint-initdb.d" }],
);

const clickhouseDsn = `tcp://${telemetry.env.CLICKHOUSE_USER}:${telemetry.env.CLICKHOUSE_PASSWORD}@${telemetry.env.CLICKHOUSE_HOST}:${telemetry.env.CLICKHOUSE_PORT}`;
const ingestionUrl = `http://${ref("ingester", "PLOYZ_PRIVATE_DOMAIN")}:4318`;

const app = service("signoz", {
  image: "signoz/signoz-community:v0.156.0",
  template: { id: "signoz", version },
  healthcheck: { path: "/api/v1/health", port: 8080, timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    SIGNOZ_TELEMETRYSTORE_PROVIDER: "clickhouse",
    SIGNOZ_TELEMETRYSTORE_CLICKHOUSE_DSN: clickhouseDsn,
    SIGNOZ_GLOBAL_EXTERNAL__URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SIGNOZ_GLOBAL_INGESTION__URL: ingestionUrl,
    SIGNOZ_ALERTMANAGER_SIGNOZ_EXTERNAL__URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SIGNOZ_USER_ROOT_ENABLED: "true",
    SIGNOZ_USER_ROOT_EMAIL: inputRef("ADMIN_EMAIL"),
    SIGNOZ_USER_ROOT_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const collector = "/signoz-otel-collector";
const ingester = service("ingester", {
  image: "signoz/signoz-otel-collector:v0.144.20",
  preDeployCommand: `${collector} migrate ready && ${collector} migrate bootstrap && ${collector} migrate sync up && ${collector} migrate async up`,
  preDeployTimeout: 1800,
  startCommand: [
    "sh",
    "-c",
    `${collector} migrate sync check && exec ${collector} --config=/etc/signoz/ingester.yaml --manager-config=/etc/signoz/opamp.yaml --copy-path=/var/tmp/collector-config.yaml`,
  ],
  replaceEntrypoint: true,
  healthcheck: { path: "/", port: 13133, timeoutSeconds: 300 },
  env: {
    SIGNOZ_OTEL_COLLECTOR_CLICKHOUSE_DSN: clickhouseDsn,
    SIGNOZ_OTEL_COLLECTOR_TIMEOUT: "10m",
    CLICKHOUSE_DSN: "${{ SIGNOZ_OTEL_COLLECTOR_CLICKHOUSE_DSN }}",
    LOW_CARDINAL_EXCEPTION_GROUPING: "false",
  },
});

const ingesterConfig = config(
  "ingester-config",
  [
    { name: "ingester.yaml", content: file("ingester.yaml") },
    { name: "opamp.yaml", content: `server_endpoint: ws://${ref("signoz", "PLOYZ_PRIVATE_DOMAIN")}:4320/v1/opamp\n` },
  ],
  [{ service: "ingester", path: "/etc/signoz" }],
);

export default template({
  id: "signoz",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.156",
  name: "SigNoz",
  description: "Self-hosted SigNoz, the open-source Datadog alternative built on OpenTelemetry: APM, traces, logs, metrics and alerts on ClickHouse.",
  category: "observability",
  icon: "signoz",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to SigNoz with this email.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters, with an uppercase letter, a lowercase letter, a digit and one of these symbols, and nothing else (no spaces): ~ ! @ # $ % ^ & * ( ) _ + ` - = { } | [ ] \\ : \" < > ? , . /",
      minLength: 12,
      pattern: strongPassword,
    }),
  ],
  services: [app, ingester, telemetry.service],
  volumes: [volume("signoz-data", [{ service: "signoz", path: "/var/lib/signoz" }], { sizeGb: 2 }), ...telemetry.volumes],
  configs: [...telemetry.configs, functions, ingesterConfig],
  groups: [group("SigNoz", ["signoz", "ingester", "clickhouse"])],
});
