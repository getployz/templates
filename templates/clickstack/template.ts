import { readFileSync } from "node:fs";
import { clickhouse, group, hex, mongodb, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * ClickStack, ClickHouse's observability stack with the HyperDX UI, the way its own Docker Compose runs it: the app
 * (UI, API, alerts and the OpAMP server that configures the collector), ClickStack's OpenTelemetry Collector, ClickHouse
 * for the telemetry and MongoDB for users, saved searches, dashboards and alerts. The first sign-up creates the team,
 * its connection to this ClickHouse and the Logs, Traces, Metrics and Sessions sources. From then on the collector takes
 * OTLP only with the team's ingestion API key, so it can serve its HTTP receiver on a public domain.
 */
const telemetry = clickhouse("clickhouse", { sizeGb: 20 });
const db = mongodb("mongodb");

const sources = JSON.stringify(JSON.parse(readFileSync(new URL("./files/sources.json", import.meta.url), "utf8")));
const connections = JSON.stringify([
  {
    name: "Local ClickHouse",
    host: `http://${telemetry.env.CLICKHOUSE_HOST}:${telemetry.env.CLICKHOUSE_HTTP_PORT}`,
    username: telemetry.env.CLICKHOUSE_USER,
    password: telemetry.env.CLICKHOUSE_PASSWORD,
  },
]);

const app = service("clickstack", {
  image: "clickhouse/clickstack:2",
  template: { id: "clickstack", version },
  healthcheck: { path: "/api/health", port: 8080, timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    FRONTEND_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    MONGO_URI: `${db.env.MONGO_URL}/hyperdx?authSource=admin`,
    EXPRESS_SESSION_SECRET: hex(32),
    TOKEN_ENCRYPTION_KEY: hex(32),
    DEFAULT_CONNECTIONS: connections,
    DEFAULT_SOURCES: sources,
    USAGE_STATS_ENABLED: "false",
    HYPERDX_LOG_LEVEL: "warn",
  },
});

const collector = service("collector", {
  image: "clickhouse/clickstack-otel-collector:2",
  healthcheck: { path: "/", port: 13133, timeoutSeconds: 180 },
  public: { port: 4318 },
  after: ["clickhouse"],
  env: {
    CLICKHOUSE_ENDPOINT: `tcp://${telemetry.env.CLICKHOUSE_HOST}:${telemetry.env.CLICKHOUSE_PORT}?dial_timeout=10s`,
    CLICKHOUSE_USER: telemetry.env.CLICKHOUSE_USER,
    CLICKHOUSE_PASSWORD: telemetry.env.CLICKHOUSE_PASSWORD,
    HYPERDX_OTEL_EXPORTER_CLICKHOUSE_DATABASE: "default",
    HYPERDX_LOG_LEVEL: "warn",
    OPAMP_SERVER_URL: `http://${ref("clickstack", "PLOYZ_PRIVATE_DOMAIN")}:4320`,
  },
});

export default template({
  id: "clickstack",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "ClickStack (HyperDX)",
  description: "Self-hosted ClickStack with the HyperDX UI: search logs, traces, metrics and session replays from OpenTelemetry, stored in ClickHouse.",
  category: "observability",
  icon: "clickstack",
  services: [app, collector, telemetry.service, db.service],
  volumes: [...telemetry.volumes, ...db.volumes],
  configs: telemetry.configs,
  groups: [group("ClickStack", ["clickstack", "collector", "clickhouse", "mongodb"])],
});

export const meta: TemplateMeta = {
  tags: ["clickstack", "hyperdx", "observability", "opentelemetry", "logs", "tracing", "session replay", "clickhouse"],
  website: "https://clickhouse.com/clickstack",
  repository: "https://github.com/ClickHouse/ClickStack",
  docs: "https://clickhouse.com/docs/use-cases/observability/clickstack",
  author: "getployz",
  primaryKeyword: "hyperdx self hosted",
  secondaryKeywords: [
    "clickstack self hosted",
    "self host hyperdx",
    "hyperdx docker",
    "clickhouse observability",
    "opentelemetry logs ui",
    "datadog alternative",
  ],
  title: "Self-host HyperDX (ClickStack): logs, traces and session replay",
  summary: "Run ClickStack with the HyperDX UI on ClickHouse on a server you rent: search logs, traces, metrics and session replays from any OpenTelemetry app.",
  about:
    "ClickStack is ClickHouse's open-source observability stack, built around the HyperDX UI. Your apps send logs, traces and metrics over OpenTelemetry, and HyperDX lets you search them all with full-text or SQL-style queries, follow a request from its trace to its logs, replay what a user saw in the browser, build dashboards and set alerts to Slack or a webhook.\n\nIt's a self-hosted alternative to Datadog, New Relic and Elastic, without per-host or per-GB pricing, and ClickHouse keeps even high-cardinality data cheap to store and quick to search. This template runs ClickStack the way its own Docker Compose does: the HyperDX app, ClickStack's OpenTelemetry Collector, ClickHouse for the telemetry and MongoDB for users, saved searches, dashboards and alerts. The first person to sign up owns it, and the collector accepts data only with your team's ingestion key, so apps anywhere, browsers included, can send to its public address.",
  replaces: [
    {
      name: "Datadog Log Management",
      url: "https://www.datadoghq.com/pricing/?product=log-management",
      price: "$0.10 per GB ingested plus $1.70 per million log events indexed",
    },
    {
      name: "New Relic",
      url: "https://newrelic.com/pricing",
      price: "$0.40 per GB over 100 GB a month",
    },
    {
      name: "HyperDX Cloud",
      url: "https://www.hyperdx.io/pricing",
      price: "$20 a month with 50 GB, then $0.40 per GB",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026. Pick more memory and disk once you keep a lot of telemetry.",
  },
  firstSteps: [
    "Open your ClickStack address, shown on the clickstack service in the dashboard, once the deploy finishes.",
    "Create your account on the form ClickStack opens with: an email and a password of 12 to 72 characters with an uppercase letter, a lowercase letter, a number and one of these symbols: `! @ # $ % ^ & * ( ) , . ? \" : { } | < > ; - + =`. The first account owns the team, and ClickStack connects it to the template's ClickHouse with Logs, Traces, Metrics and Sessions ready to search.",
    "Copy your **Ingestion API key** from **Team settings** → **API keys**. On an app's service in the same environment, add `OTEL_EXPORTER_OTLP_ENDPOINT` with the value `http://${{ clickstack-collector.PLOYZ_PRIVATE_DOMAIN }}:4318` (use the collector's name as it shows on your canvas), `OTEL_EXPORTER_OTLP_HEADERS` as a Sealed variable with the value `authorization=<your key>`, and `OTEL_SERVICE_NAME` with the app's name, then deploy it.",
    "Use the app once and open **Search**: its logs show within seconds. Click a log line and choose **View Trace** to follow the request it belongs to.",
  ],
  faqs: [
    {
      q: "Is self-hosted ClickStack free?",
      a: "Yes. ClickStack and its HyperDX UI are open source under the MIT license, with no limit on users, hosts or data, so you pay only for the server. ClickHouse also runs ClickStack as a managed service in ClickHouse Cloud, which this template doesn't use.",
    },
    {
      q: "What's the difference between HyperDX and ClickStack?",
      a: "HyperDX is the UI: search, traces, session replay, dashboards and alerts. ClickHouse acquired HyperDX and now ships it as ClickStack, together with its OpenTelemetry Collector and ClickHouse. The app still calls its settings and variables HyperDX, and this template runs the whole stack.",
    },
    {
      q: "How do my apps send data?",
      a: "Over OpenTelemetry (OTLP) to the collector, with your team's **Ingestion API key** in the `authorization` header. Apps in the same environment use the private address, `http://${{ clickstack-collector.PLOYZ_PRIVATE_DOMAIN }}:4318`. Apps anywhere else, browsers included, use the address shown on the collector service, such as `https://clickstack-collector.example.com`. Most OpenTelemetry SDKs read `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS=authorization=<key>` and `OTEL_SERVICE_NAME`; **Help** → **Setup instructions** in ClickStack covers each language. The public address takes OTLP over HTTP; gRPC on port 4317 is open only on the private network.",
    },
    {
      q: "Can anyone send data to my collector?",
      a: "No. The collector refuses every OTLP request without your team's ingestion key, and until the first account exists it has no OTLP receiver at all. If a key leaks, rotate it under **Team settings** → **API keys** and update your apps.",
    },
    {
      q: "Who can open my ClickStack?",
      a: "Anyone with the address reaches ClickStack's own sign-in. The first person to open it creates the account that owns the team, so do it right after the deploy. After that the sign-up page is closed, and everyone else needs an invite. ClickStack keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add teammates?",
      a: "Open **Team settings** → **Members** → **Invite Team Member** and enter their email. ClickStack doesn't send email, so choose **Copy URL** next to the pending invite and send the link yourself. They set their own password when they open it.",
    },
    {
      q: "Can I reset a forgotten password?",
      a: "Not from ClickStack: it has no password reset or change. For a teammate, delete them under **Team settings** → **Members** and invite them again. Keep the owner's password in a password manager.",
    },
    {
      q: "How long does ClickStack keep my data?",
      a: "30 days. To change it, set `HYPERDX_OTEL_EXPORTER_TABLES_TTL` on the collector service to a duration such as `168h` (7 days) or `2160h` (90 days), plus `HYPERDX_OTEL_EXPORTER_RECONCILE_TABLE_TTL` set to `true` so the collector applies it to the tables it already made, and deploy. `HYPERDX_OTEL_EXPORTER_LOGS_TTL`, `_TRACES_TTL`, `_METRICS_TTL` and `_SESSIONS_TTL` set one signal each. ClickHouse holds the data on a 20 GB volume, so grow the volume before you keep more.",
    },
    {
      q: "Where does ClickStack keep my data?",
      a: "Logs, traces, metrics and session replays are in ClickHouse. Users, saved searches, dashboards, alerts and the team's keys are in MongoDB. The clickstack and collector services keep nothing on disk.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 553,
    services: {
      clickstack: 291,
      collector: 47,
      clickhouse: 109,
      mongodb: 106,
    },
    diskMb: 16,
  },
  license: "MIT",
  pairsWith: ["signoz", "grafana", "uptime-kuma", "sentry"],
};
