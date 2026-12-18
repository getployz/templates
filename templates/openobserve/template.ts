import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["openobserve", "observability", "logs", "metrics", "tracing", "opentelemetry", "elasticsearch-alternative", "s3", "postgres"],
  website: "https://openobserve.ai",
  repository: "https://github.com/openobserve/openobserve",
  docs: "https://openobserve.ai/docs/",
  author: "getployz",
  primaryKeyword: "openobserve self hosted",
  secondaryKeywords: [
    "self host openobserve",
    "openobserve docker",
    "openobserve s3",
    "elasticsearch alternative for logs",
    "datadog alternative",
    "opentelemetry backend",
  ],
  title: "Self-host OpenObserve: logs, metrics and traces on S3",
  summary: "Run OpenObserve on S3 storage and PostgreSQL on a server you rent: search logs, metrics and traces from OpenTelemetry or Fluent Bit, with dashboards and alerts.",
  about: "OpenObserve is an observability platform for logs, metrics, traces and frontend monitoring in one Rust binary. It stores everything as compressed Parquet files in object storage, so a month of logs takes a fraction of the disk Elasticsearch needs, and you query it with SQL or PromQL from its own UI, dashboards and alerts.\n\nIt's a self-hosted alternative to Datadog, Elasticsearch and Splunk. This template runs OpenObserve in single-node mode the way its docs describe for production: the app with a small volume for incoming data, an S3 store for the Parquet files, and PostgreSQL for users, streams, dashboards and alerts. You pick the admin email and password at install, then send data from any OpenTelemetry SDK, Fluent Bit, Vector or plain HTTP.",
  replaces: [
    {
      name: "Datadog Log Management",
      url: "https://www.datadoghq.com/pricing/?product=log-management",
      price: "$0.10 per ingested GB, plus $1.70 per million events indexed",
    },
    {
      name: "Elastic Cloud",
      url: "https://www.elastic.co/pricing",
      price: "$99 a month",
    },
    {
      name: "OpenObserve Cloud",
      url: "https://openobserve.ai/pricing/",
      price: "$0.50 per ingested GB",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your OpenObserve address, shown on the openobserve service in the dashboard, once the deploy finishes.",
    "Sign in with the email and password you chose at install. You land in the `default` organization.",
    "Open **Data sources**. It shows ready-to-paste settings for OpenTelemetry, Fluent Bit, Vector, curl and more, with your address and an ingestion token filled in.",
    "Send something, such as the **Custom** → **Logs** → **Curl** example, then open **Logs**, pick the stream and choose **Run query** to see it.",
  ],
  faqs: [
    {
      q: "Is self-hosted OpenObserve free?",
      a: "Yes. OpenObserve is open source under the AGPLv3, with no limit on data, users or retention in single-node mode, so you pay only for the server. Single sign-on, role-based access and a few other features are in OpenObserve Enterprise, which is free to self-host up to 200 GB of ingestion a day but is a separate build; this template runs the open-source one.",
    },
    {
      q: "How do my apps send data?",
      a: "Over HTTP to your OpenObserve address, with your email and password or the ingestion token from **Data sources** as Basic auth. For OpenTelemetry, set `OTEL_EXPORTER_OTLP_ENDPOINT` to `https://<your address>/api/default` and `OTEL_EXPORTER_OTLP_HEADERS` to `Authorization=Basic <token>`; OpenObserve takes OTLP over HTTP for logs, metrics and traces. Apps on your Servers can use OTLP over gRPC on port 5081 of the openobserve service's private address instead. Fluent Bit, Vector, Logstash, Prometheus remote write and the Elasticsearch bulk API work too.",
    },
    {
      q: "Who can open my OpenObserve?",
      a: "Anyone with the address reaches OpenObserve's own sign-in, and your apps send data to the same address with their credentials. There's no sign-up: the only account is the admin made from your install inputs, and you add everyone else under **IAM** → **Users**. OpenObserve keeps its own accounts and tokens, so there's no Ployz login in front of it.",
    },
    {
      q: "OpenObserve or Elasticsearch and Kibana?",
      a: "OpenObserve takes the Elasticsearch bulk API, so Fluent Bit, Vector and Logstash pointed at Elasticsearch work with a URL change. It stores logs as Parquet in S3 instead of keeping indexes on local disks, which OpenObserve puts at about 140 times less storage, and it runs as one binary instead of a JVM cluster. Pick Elasticsearch for its full-text relevance search and plugin ecosystem; pick OpenObserve for cheap, long log retention with SQL.",
    },
    {
      q: "I forgot my password. How do I get back in?",
      a: "OpenObserve has no password-reset email. Another admin can set a new password for you under **IAM** → **Users**, so add a second admin early. Changing the password input or `ZO_ROOT_USER_PASSWORD` after install doesn't change the existing account.",
    },
    {
      q: "How long does OpenObserve keep my data?",
      a: "Ten years by default. Set a shorter retention for each stream under **Streams** → the stream's **Stream details**, or for everything with `ZO_COMPACT_DATA_RETENTION_DAYS` on the openobserve service. Old Parquet files are deleted from the S3 store when they expire.",
    },
    {
      q: "Where does OpenObserve keep my data?",
      a: "Logs, metrics and traces are Parquet files in the S3 store. Users, streams, dashboards, alerts and settings are in PostgreSQL. Incoming data waits on the openobserve service's 5 GB volume, which also caches recent files, until it's written to S3 within about ten minutes. The S3 store and PostgreSQL each have their own volume on your Server.",
    },
  ],
  verified: "2026-12-18",
  license: "AGPL-3.0-only",
  pairsWith: ["grafana", "uptime-kuma", "gatus", "jaeger"],
};

import { group, input, inputRef, postgres, rustfs, service, template, volume } from "../../src/helpers.ts";

const version = 2;
const db = postgres("postgres", { database: "openobserve" });
const s3 = rustfs("s3", { sizeGb: 20, buckets: "openobserve" });

const classes = ["[a-z]", "[A-Z]", "[0-9]", "[^a-zA-Z0-9]"];
const orders = (rest: string[]): string[][] =>
  rest.length === 0 ? [[]] : rest.flatMap((first, i) => orders(rest.filter((_, j) => j !== i)).map((tail) => [first, ...tail]));
const strongPassword = orders(classes)
  .map((order) => `.*${order.join(".*")}.*`)
  .join("|");

const app = service("openobserve", {
  image: "openobserve/openobserve:v1.2.0",
  template: { id: "openobserve", version },
  healthcheck: { path: "/healthz", port: 5080, timeoutSeconds: 180 },
  public: { port: 5080 },
  env: {
    ZO_ROOT_USER_EMAIL: inputRef("ROOT_EMAIL"),
    ZO_ROOT_USER_PASSWORD: inputRef("ROOT_PASSWORD"),
    ZO_WEB_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ZO_DATA_DIR: "/data",
    ZO_META_STORE: "postgres",
    ZO_META_POSTGRES_DSN: db.env.DATABASE_URL,
    ZO_LOCAL_MODE_STORAGE: "s3",
    ZO_S3_PROVIDER: "s3",
    ZO_S3_SERVER_URL: s3.env.S3_ENDPOINT,
    ZO_S3_REGION_NAME: s3.env.S3_REGION,
    ZO_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    ZO_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    ZO_S3_BUCKET_NAME: "openobserve",
  },
});

export default template({
  id: "openobserve",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.2",
  name: "OpenObserve",
  description: "Self-hosted OpenObserve, the open-source Elasticsearch and Datadog alternative: logs, metrics and traces stored as Parquet in S3, with SQL search, dashboards and alerts.",
  category: "observability",
  icon: "openobserve",
  inputs: [
    input.string("ROOT_EMAIL", {
      label: "Admin email",
      hint: "You sign in to OpenObserve with this email. Use lowercase letters only.",
      required: true,
      format: "email",
      pattern: "[a-z0-9_+]([a-z0-9_+.-]*[a-z0-9_+])?@[a-z0-9]+([.-][a-z0-9]+)*\\.[a-z]{2,}",
    }),
    input.secret("ROOT_PASSWORD", {
      label: "Admin password",
      hint: "8 to 128 characters, with an uppercase letter, a lowercase letter, a digit and a symbol such as ! or #. Only used to create the admin; change it later in OpenObserve.",
      minLength: 8,
      maxLength: 128,
      pattern: strongPassword,
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [volume("openobserve-data", [{ service: "openobserve", path: "/data" }], { sizeGb: 5 }), ...db.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("OpenObserve", ["openobserve", "postgres", "s3"])],
});
