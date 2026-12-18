import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, postgres, ref, rustfs, service, template, volume } from "../../src/helpers.ts";

const version = 2;
const file = (name: string): string => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "grafana" });
const s3 = rustfs("s3", { sizeGb: 20, buckets: "loki" });

/**
 * Loki has no UI and no accounts, so it stays private: apps on the Servers push to it, and the Grafana beside it, signed
 * in from the Ployz user like the Grafana template, is where people read the logs. Loki keeps chunks and its index in S3
 * and only its write-ahead log and compactor scratch on the volume. The config file can't hold a Sealed value, so
 * `-config.expand-env` fills the S3 keys in from the service's variables.
 */
const loki = service("loki", {
  image: "grafana/loki:3.7",
  template: { id: "loki", version },
  startCommand: ["-config.file=/etc/loki-ployz/loki.yaml", "-config.expand-env=true"],
  healthcheck: { path: "/ready", port: 3100, timeoutSeconds: 180 },
  env: {
    S3_HOST: `${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}:8333`,
    S3_BUCKET: "loki",
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

const grafana = service("grafana", {
  image: "grafana/grafana:13.0",
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000, login: { userHeader: "X-WEBAUTH-USER" } },
  env: {
    LOKI_URL: `http://${ref("loki", "PLOYZ_PRIVATE_DOMAIN")}:3100`,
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
  id: "loki",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3.7",
  name: "Loki",
  description: "Grafana Loki for your logs, stored in S3, with Grafana behind your Ployz login to search them. Apps send logs over OpenTelemetry.",
  category: "observability",
  icon: "loki",
  services: [loki, grafana, db.service, s3.service],
  volumes: [volume("loki-data", [{ service: "loki", path: "/loki" }], { sizeGb: 5 }), ...db.volumes, ...s3.volumes],
  configs: [
    config("settings", [{ name: "loki.yaml", content: file("loki.yaml") }], [{ service: "loki", path: "/etc/loki-ployz" }]),
    config("grafana-datasources", [{ name: "loki.yaml", content: file("datasources.yaml") }], [{ service: "grafana", path: "/etc/grafana/provisioning/datasources" }]),
    ...s3.configs,
  ],
  groups: [group("Loki", ["loki", "grafana", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["loki", "grafana", "logs", "log management", "observability", "opentelemetry", "s3"],
  website: "https://grafana.com/oss/loki/",
  repository: "https://github.com/grafana/loki",
  docs: "https://grafana.com/docs/loki/latest/",
  author: "getployz",
  primaryKeyword: "grafana loki docker",
  secondaryKeywords: [
    "self hosted loki",
    "loki docker compose",
    "deploy grafana loki",
    "loki s3",
    "loki opentelemetry",
    "self hosted log management",
  ],
  title: "Self-host Grafana Loki with Docker: logs in S3, searched in Grafana",
  summary: "Run Grafana Loki with S3 storage on a server you rent, with Grafana behind your Ployz login to search your apps' logs. Apps send logs over OpenTelemetry.",
  about:
    "Grafana Loki is a log store built like Prometheus, but for logs. Instead of indexing every word, it indexes a few labels such as the service name and keeps the log lines compressed in object storage, so it costs a fraction of Elasticsearch to run and keep. You search it with LogQL in Grafana: filter by labels, grep the lines, and turn them into counts and graphs.\n\nThis template runs Loki 3.7 in single-binary mode with its chunks and index in an S3 store on your Server, and 31 days of retention. Loki has no UI of its own, so Grafana comes with it, signed in from your Ployz account, with Loki already added as its data source and Logs Drilldown ready to browse. Your apps send logs to Loki over OpenTelemetry (OTLP over HTTP) on its private address.",
  replaces: [
    {
      name: "Grafana Cloud Pro",
      url: "https://grafana.com/pricing/",
      price: "From $19 a month plus $0.50 per GB of logs",
    },
    {
      name: "Datadog Log Management",
      url: "https://www.datadoghq.com/pricing/?product=log-management",
      price: "$0.10 per ingested GB, plus $1.70 per million events indexed",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open the Grafana address, shown on the loki-grafana service in the dashboard, once the deploy finishes.",
    "Choose **Continue with Ployz** and sign in. Grafana opens already signed in as you, with Loki added as its data source.",
    "Send your app's logs: on your app's service in the same environment, add the variables `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` with the value `http://${{ loki.PLOYZ_PRIVATE_DOMAIN }}:3100/otlp/v1/logs`, `OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` with `http/protobuf`, and `OTEL_SERVICE_NAME` with your app's name, then **Deploy**. Your app needs an OpenTelemetry SDK or agent to send them; use your Loki service's name in place of `loki`.",
    "In Grafana, open **Drilldown** → **Logs**. Each service that sends logs gets a panel; open one to read its lines, or use **Explore** with a LogQL query such as `{service_name=\"my-app\"} |= \"error\"`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Loki free?",
      a: "Yes. Loki and Grafana OSS are open source under the AGPL-3.0 license, so you pay only for the server.",
    },
    {
      q: "How do I sign in?",
      a: "With your Ployz account, on the Grafana address. Grafana signs you in by your email, with the Admin role, and every member of your Ployz organization gets their own Grafana user the first time they open it. Loki itself has no address on the internet and no login: only Grafana and the services on your Servers reach it.",
    },
    {
      q: "How do my apps send logs?",
      a: "Over OpenTelemetry. Loki takes OTLP logs over HTTP at `http://<loki private address>:3100/otlp/v1/logs`, so any app with an OpenTelemetry SDK, an OpenTelemetry Collector or Grafana Alloy can send them: set `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` to that address, `OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` to `http/protobuf` and `OTEL_SERVICE_NAME` to the app's name. Grafana Alloy, Fluent Bit and Vector can also push to Loki's own API at `http://<loki private address>:3100/loki/api/v1/push`. The `service.name` resource attribute becomes the `service_name` label you search by.",
    },
    {
      q: "Does Loki collect my containers' logs on its own?",
      a: "No. Collecting every container's output needs an agent with access to the Docker socket or the host's log files, and Ployz doesn't give a service either. Your apps send their own logs over OpenTelemetry instead. Ployz still shows each service's own logs in the dashboard.",
    },
    {
      q: "Can apps outside my Servers send logs?",
      a: "Not directly. Loki has no authentication of its own, so it has no public address. Run an OpenTelemetry Collector or Grafana Alloy next to Loki with its own authenticated public endpoint if you need that.",
    },
    {
      q: "Who can reach Loki on its private address?",
      a: "Any service on your Servers, without a login, both to push logs and to query them. Grafana also trusts the `X-WEBAUTH-USER` header it gets, so another service that reaches Grafana's private address can act as any user. Run only services you trust next to them.",
    },
    {
      q: "How long does Loki keep my logs?",
      a: "31 days. Loki's compactor deletes older logs from the S3 store. To change it, edit `retention_period` in the loki-settings config, such as `2160h` for 90 days, then **Deploy**. The S3 store's volume starts at 20 GB; grow it under its **Settings** → **Storage limit** in the dashboard.",
    },
    {
      q: "Where does Loki keep my data?",
      a: "Log chunks and the index are in the S3 store, on its own volume. The loki-data volume holds the write-ahead log, which replays lines Loki hadn't written to S3 yet after a restart. Grafana keeps its users, dashboards and alerts in PostgreSQL.",
    },
    {
      q: "Can I add Prometheus or other data sources to this Grafana?",
      a: "Yes. Add the Prometheus template to the same environment, then in Grafana open **Connections** → **Data sources** → **Add data source** → **Prometheus** and enter `http://<prometheus private address>:9090`. Metrics and logs then sit side by side in the same dashboards.",
    },
    {
      q: "Loki or Elasticsearch?",
      a: "Loki indexes only labels and keeps lines compressed in S3, so it needs far less memory and disk than Elasticsearch, but a search that isn't narrowed by labels reads more data. Pick Elasticsearch or OpenSearch for full-text relevance search across everything; pick Loki for cheap, long retention you search by service and grep.",
    },
  ],
  pairsWith: ["prometheus", "jaeger", "openobserve", "signoz", "uptime-kuma"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 355,
    services: {
      loki: 71,
      grafana: 182,
      postgres: 60,
      s3: 42,
    },
    diskMb: 16,
  },
};
