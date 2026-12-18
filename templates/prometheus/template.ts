import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const settings = `# Prometheus reads this file when it starts. Edit it here, then deploy to apply it.
# Reference: https://prometheus.io/docs/prometheus/latest/configuration/configuration/

global:
  scrape_interval: 30s
  evaluation_interval: 30s

storage:
  tsdb:
    # OpenTelemetry senders batch and retry, so their samples can arrive a little out of order.
    out_of_order_time_window: 30m

scrape_configs:
  - job_name: prometheus
    static_configs:
      - targets: ["localhost:9090"]

  # Scrape a service on your Servers by its private address (shown on the
  # service in the dashboard) and the port its metrics are on:
  #
  # - job_name: my-app
  #   metrics_path: /metrics
  #   static_configs:
  #     - targets: ["my-app.internal:8080"]
`;

const app = service("prometheus", {
  image: "prom/prometheus:v3",
  template: { id: "prometheus", version },
  startCommand: [
    "--config.file=/etc/prometheus-ployz/prometheus.yml",
    "--storage.tsdb.path=/prometheus",
    "--storage.tsdb.retention.time=30d",
    "--storage.tsdb.retention.size=8GB",
    "--web.enable-remote-write-receiver",
    "--web.enable-otlp-receiver",
  ],
  healthcheck: { path: "/-/ready", port: 9090, timeoutSeconds: 300 },
  public: {
    port: 9090,
    login: true,
    appAuthOff:
      "Prometheus has no accounts of its own: its UI and API answer anyone who reaches them, so the Ployz login is what keeps the public address yours.",
  },
});

export default template({
  id: "prometheus",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3",
  name: "Prometheus",
  description: "Metrics monitoring with Prometheus: scrape your services, take OpenTelemetry and remote-write pushes, and query with PromQL, behind your Ployz login.",
  category: "observability",
  icon: "prometheus",
  services: [app],
  volumes: [volume("prometheus-data", [{ service: "prometheus", path: "/prometheus" }], { sizeGb: 10 })],
  configs: [config("settings", [{ name: "prometheus.yml", content: settings }], [{ service: "prometheus", path: "/etc/prometheus-ployz" }])],
  groups: [group("Prometheus", ["prometheus"])],
});

export const meta: TemplateMeta = {
  tags: ["prometheus", "metrics", "monitoring", "observability", "promql", "opentelemetry", "time series"],
  website: "https://prometheus.io",
  repository: "https://github.com/prometheus/prometheus",
  docs: "https://prometheus.io/docs/",
  author: "getployz",
  primaryKeyword: "prometheus docker",
  secondaryKeywords: [
    "self hosted prometheus",
    "prometheus docker compose",
    "deploy prometheus",
    "prometheus server",
    "prometheus remote write",
    "prometheus opentelemetry",
  ],
  title: "Self-host Prometheus with Docker, behind your Ployz login",
  summary: "Run Prometheus on a server you rent: scrape your services, take OpenTelemetry and remote-write pushes, and query metrics with PromQL, behind your Ployz login.",
  about:
    "Prometheus is the open-source monitoring system most of the cloud-native world exports metrics to. It scrapes a `/metrics` page from each of your services on a schedule, stores the numbers as time series, and lets you query, graph and alert on them with PromQL. Grafana, Kubernetes, databases, proxies and thousands of exporters speak its format.\n\nThis template runs Prometheus 3 from its official Docker image with 30 days of history on a 10 GB volume, behind your Ployz login. Its scrape config is a file you edit in the dashboard, and it also accepts metrics pushed over OpenTelemetry (OTLP over HTTP) and Prometheus remote write on its private address, so apps on your Servers can send metrics without being scraped. Point Grafana at it for dashboards.",
  replaces: [
    {
      name: "Grafana Cloud Pro",
      url: "https://grafana.com/pricing/",
      price: "From $19 a month plus $6.50 per 1,000 metric series",
    },
    {
      name: "Datadog Infrastructure Pro",
      url: "https://www.datadoghq.com/pricing/",
      price: "$15 per host a month",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 0,
    note: "Prometheus idles at about 50 MB of memory and grows with the number of series you collect, so it fits on a Server you already run. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, if you want one just for monitoring.",
  },
  firstSteps: [
    "Open your Prometheus address, shown on the prometheus service in the dashboard, once the deploy finishes.",
    "Choose **Continue with Ployz** and sign in as you do to Ployz. Prometheus opens on its **Query** page.",
    "Open **Status** → **Target health**. Prometheus already scrapes itself, so the `prometheus` target shows **UP**.",
    "Type `rate(prometheus_http_requests_total[5m])` in the query box, choose **Execute**, then the **Graph** tab to see your first graph.",
    "To watch your own services, open the prometheus-settings config in the dashboard, add a job under `scrape_configs` with the service's private address and metrics port, then **Deploy**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Prometheus free?",
      a: "Yes. Prometheus is open source under the Apache-2.0 license, a graduated project of the Cloud Native Computing Foundation, with no paid edition. You pay only for the server.",
    },
    {
      q: "How do I sign in to Prometheus?",
      a: "With your Ployz account. Prometheus has no users or passwords of its own, so its address asks for your Ployz login, and members of your Ployz organization can open it. To let someone in, invite them to your Ployz organization.",
    },
    {
      q: "How do I add a service to scrape?",
      a: "Open the prometheus-settings config on the canvas, add a job under `scrape_configs` with the service's private address and the port its metrics are on, such as `targets: [\"n8n.internal:5678\"]`, then **Deploy**. The private address is shown on each service in the dashboard. Prometheus reads the file when it starts, and its **Status** → **Target health** page shows whether each target answers. Many apps serve metrics at `/metrics` once you turn them on, such as `N8N_METRICS=true` for n8n.",
    },
    {
      q: "Can my apps push metrics instead?",
      a: "Yes, from your Servers. Prometheus takes OpenTelemetry metrics over HTTP at `http://<private address>:9090/api/v1/otlp`, so set `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` to `http://<private address>:9090/api/v1/otlp/v1/metrics` and `OTEL_EXPORTER_OTLP_METRICS_PROTOCOL` to `http/protobuf` on your app's service. Prometheus remote write from another Prometheus, Grafana Alloy or Vector goes to `http://<private address>:9090/api/v1/write`. The public address is behind your Ployz login, so pushes from outside your Servers don't get through.",
    },
    {
      q: "Who can reach Prometheus on its private address?",
      a: "Any service on your Servers, without a login, since Prometheus has none. That's how Grafana and your apps read and send metrics. Run only services you trust next to it.",
    },
    {
      q: "How do I see my metrics in Grafana?",
      a: "Add the Grafana template to the same environment. In Grafana, open **Connections** → **Data sources** → **Add data source** → **Prometheus**, enter `http://<private address>:9090` with the prometheus service's private address, and choose **Save & test**. Then import a dashboard or build your own.",
    },
    {
      q: "How long does Prometheus keep my metrics?",
      a: "30 days, or until they take 8 GB, whichever comes first, on a 10 GB volume. To keep more, grow the prometheus-data volume under its **Settings** → **Storage limit** in the dashboard, then raise `--storage.tsdb.retention.size` and `--storage.tsdb.retention.time` in the prometheus service's start command.",
    },
    {
      q: "Can Prometheus send alerts?",
      a: "Prometheus evaluates alerting rules, but sends notifications through a separate Alertmanager, which this template doesn't include. For email, Slack or webhook alerts without one, use Grafana's alerting on top of this Prometheus.",
    },
    {
      q: "Can it monitor my Servers' CPU, memory and disk?",
      a: "Not on its own. Server metrics come from node exporter, which reads the host's `/proc` and `/sys`, and this template doesn't run it. Ployz shows each service's and Server's CPU, memory, network and disk on its **Monitoring** tab in the dashboard instead.",
    },
  ],
  pairsWith: ["grafana", "loki", "jaeger", "uptime-kuma", "n8n"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 43,
    services: {
      prometheus: 43,
    },
    diskMb: 1,
  },
};
