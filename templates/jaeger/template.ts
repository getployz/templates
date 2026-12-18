import type { TemplateMeta } from "../../src/meta.ts";
import { clickhouse, config, group, service, template } from "../../src/helpers.ts";

const version = 1;

const settings = `# Jaeger reads this file when it starts. Edit it here, then deploy to apply it.
# Reference: https://www.jaegertracing.io/docs/2.23/deployment/configuration/

service:
  extensions: [jaeger_storage, jaeger_query, healthcheckv2]
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [jaeger_storage_exporter]
  telemetry:
    logs:
      level: info

extensions:
  healthcheckv2:
    use_v2: true
    http:
      endpoint: 0.0.0.0:13133

  jaeger_query:
    storage:
      traces: clickhouse
      metrics: clickhouse

  jaeger_storage:
    backends:
      clickhouse: &clickhouse
        clickhouse:
          addresses:
            - \${env:CLICKHOUSE_ADDRESS}
          database: jaeger
          auth:
            basic:
              username: \${env:CLICKHOUSE_USER}
              password: \${env:CLICKHOUSE_PASSWORD}
          create_schema: true
          table_engine:
            merge_tree: {}
          # How long spans are kept. Jaeger sets it when it creates its tables on
          # the first start, so change it before your first deploy.
          ttl: 168h
    metric_backends:
      clickhouse: *clickhouse

receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:

exporters:
  jaeger_storage_exporter:
    trace_storage: clickhouse
`;

const store = clickhouse("clickhouse", { sizeGb: 20, env: { CLICKHOUSE_DB: "jaeger" } });

/**
 * Jaeger v2 is an OpenTelemetry Collector with Jaeger's query service and UI built in. Its traces go to ClickHouse,
 * where Jaeger creates its tables with a TTL on the first start, so old spans expire on their own, and the Monitor tab
 * reads request rates, errors and latency from the same tables. The UI has no accounts, so the Ployz login gates it;
 * OTLP stays on the private address. The config file can't hold a Sealed value, so the collector's `${env:…}` reads the
 * ClickHouse password from the service's variables.
 */
const jaeger = service("jaeger", {
  image: "jaegertracing/jaeger:2.23.0",
  template: { id: "jaeger", version },
  startCommand: ["--config", "/etc/jaeger-ployz/config.yaml"],
  healthcheck: { path: "/status", port: 13133, timeoutSeconds: 120 },
  public: {
    port: 16686,
    login: true,
    appAuthOff: "Jaeger has no accounts of its own: its UI and API answer anyone who reaches them, so the Ployz login is what keeps the public address yours.",
  },
  env: {
    CLICKHOUSE_ADDRESS: `${store.env.CLICKHOUSE_HOST}:${store.env.CLICKHOUSE_PORT}`,
    CLICKHOUSE_USER: store.env.CLICKHOUSE_USER,
    CLICKHOUSE_PASSWORD: store.env.CLICKHOUSE_PASSWORD,
  },
});

export default template({
  id: "jaeger",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "2.23",
  name: "Jaeger",
  description: "Distributed tracing with Jaeger v2: apps send OpenTelemetry traces, ClickHouse keeps them, and the Jaeger UI sits behind your Ployz login.",
  category: "observability",
  icon: "jaeger",
  services: [jaeger, store.service],
  volumes: [...store.volumes],
  configs: [config("settings", [{ name: "config.yaml", content: settings }], [{ service: "jaeger", path: "/etc/jaeger-ployz" }]), ...store.configs],
  groups: [group("Jaeger", ["jaeger", "clickhouse"])],
});

export const meta: TemplateMeta = {
  tags: ["jaeger", "tracing", "distributed tracing", "observability", "opentelemetry", "otlp", "apm", "clickhouse"],
  website: "https://www.jaegertracing.io",
  repository: "https://github.com/jaegertracing/jaeger",
  docs: "https://www.jaegertracing.io/docs/latest/",
  author: "getployz",
  primaryKeyword: "jaeger docker",
  secondaryKeywords: [
    "self hosted jaeger",
    "jaeger tracing",
    "jaeger docker compose",
    "deploy jaeger",
    "jaeger opentelemetry",
    "jaeger clickhouse",
  ],
  title: "Self-host Jaeger with Docker: OpenTelemetry tracing on ClickHouse",
  summary: "Run Jaeger v2 on a server you rent, with traces in ClickHouse and the Jaeger UI behind your Ployz login. Apps send traces over OpenTelemetry.",
  about:
    "Jaeger is the distributed tracing system that started at Uber and graduated from the CNCF. Each request through your apps becomes a trace: a timeline of every service, database call and queue hop it touched, with how long each took and where it failed. You search traces by service, operation, tags and duration, compare two of them side by side, and see which services call which on the dependency graph.\n\nJaeger v2 is built on the OpenTelemetry Collector, so your apps send it traces over OTLP with any OpenTelemetry SDK. This template runs Jaeger 2.23 with its traces in ClickHouse, where they expire after 7 days, and the Monitor tab showing each service's request rate, error rate and latency from the same data. The Jaeger UI is behind your Ployz login, and apps on your Servers send traces to its private address.",
  replaces: [
    {
      name: "Datadog APM",
      url: "https://www.datadoghq.com/pricing/?product=apm--continuous-profiler",
      price: "$31 per host a month, billed annually",
    },
    {
      name: "Grafana Cloud Pro",
      url: "https://grafana.com/pricing/",
      price: "From $19 a month plus $0.50 per GB of traces",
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
    "Open the Jaeger address, shown on the jaeger service in the dashboard, once the deploy finishes.",
    "Choose **Continue with Ployz** and sign in. The Jaeger UI opens on **Search**.",
    "Send your app's traces: on your app's service in the same environment, add the variables `OTEL_EXPORTER_OTLP_ENDPOINT` with the value `http://${{ jaeger.PLOYZ_PRIVATE_DOMAIN }}:4318` and `OTEL_SERVICE_NAME` with your app's name, then **Deploy**. Your app needs an OpenTelemetry SDK or agent to send them; use your Jaeger service's name in place of `jaeger`.",
    "In Jaeger, pick your app under **Service** and choose **Find Traces**. Open a trace to see each span on its timeline, or open **Monitor** for the service's request rate, errors and latency.",
  ],
  faqs: [
    {
      q: "Is self-hosted Jaeger free?",
      a: "Yes. Jaeger is open source under the Apache 2.0 license, a graduated CNCF project, and ClickHouse is Apache 2.0 too, so you pay only for the server.",
    },
    {
      q: "How do I sign in?",
      a: "With your Ployz account, on the Jaeger address. Jaeger has no accounts of its own, so the Ployz login is what keeps its UI yours, and every member of your Ployz organization can open it.",
    },
    {
      q: "How do my apps send traces?",
      a: "Over OpenTelemetry (OTLP). Jaeger takes OTLP over HTTP on port 4318 and over gRPC on port 4317 of its private address. Most OpenTelemetry SDKs and auto-instrumentation agents read `OTEL_EXPORTER_OTLP_ENDPOINT`, so on a service in the same environment set it to `http://${{ jaeger.PLOYZ_PRIVATE_DOMAIN }}:4318` and set `OTEL_SERVICE_NAME` to the app's name. For an app in another environment, copy Jaeger's `PLOYZ_PRIVATE_DOMAIN` from its **Variables** tab and use `http://<that address>:4318` as a plain value. Jaeger v2 dropped the old Jaeger client protocols; use an OpenTelemetry SDK.",
    },
    {
      q: "Can apps outside my Servers send traces?",
      a: "Not directly. Jaeger's OTLP receiver has no authentication, so it has no public address. Run an OpenTelemetry Collector next to Jaeger with its own authenticated public endpoint if you need that.",
    },
    {
      q: "Who can reach Jaeger on its private address?",
      a: "Any service on your Servers, without a login, both to send traces and to read them through Jaeger's API on port 16686. Run only services you trust next to it.",
    },
    {
      q: "How long does Jaeger keep my traces?",
      a: "7 days. ClickHouse deletes older spans on its own. Jaeger sets the retention when it creates its tables on the first start, so change it before your first **Deploy**: edit `ttl` in the jaeger-settings config of the staged template, such as `720h` for 30 days. Changing it after the first deploy doesn't alter tables Jaeger already made. The ClickHouse volume starts at 20 GB; grow it under its **Settings** → **Storage limit** in the dashboard.",
    },
    {
      q: "What does the Monitor tab show?",
      a: "Jaeger's Service Performance Monitoring: each service's request rate, error rate and latency percentiles, and the same per operation, worked out from the spans in ClickHouse. It needs no Prometheus, and it fills in as soon as traces arrive.",
    },
    {
      q: "Why ClickHouse and not Elasticsearch or Cassandra?",
      a: "ClickHouse compresses spans well, answers trace searches quickly on a small server, and expires old spans on its own, so nothing needs a cleanup job. Jaeger still marks its ClickHouse storage experimental, meaning the table layout can change between Jaeger releases; this template pins one Jaeger release, and a template update that moves to a newer one says so.",
    },
    {
      q: "Jaeger or Grafana Tempo or SigNoz?",
      a: "Jaeger is tracing only, with the classic trace search, timeline and comparison views and a dependency graph. Tempo also stores only traces, but you read them in Grafana next to metrics and logs. SigNoz keeps traces, logs and metrics together in one app with dashboards and alerts. Pick Jaeger for a light, focused tracing UI; pick SigNoz if you want logs and metrics in the same place.",
    },
  ],
  pairsWith: ["prometheus", "loki", "signoz", "openobserve"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 67,
    services: {
      jaeger: 19,
      clickhouse: 48,
    },
    diskMb: 9,
  },
};
