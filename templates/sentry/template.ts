import { readFileSync } from "node:fs";
import {
  clickhouse,
  config,
  group,
  input,
  inputRef,
  kafka,
  memcached,
  postgres,
  redis,
  ref,
  secret,
  seaweedfs,
  service,
  template,
  volume,
  type CheckedService,
  type TemplateHealthcheck,
} from "../../src/helpers.ts";

const VERSION = "26.11.0";
const DIGESTS: Record<string, string> = {
  sentry: "sha256:f62e403de4bc0fd68c17f6b9c0e3ff41c9f98350b2ddfa6933dbb3576205d9e1",
  snuba: "sha256:d87ebd89f454b34ffb87f70963c83f4346d76614b63bcd785536617d28374293",
  relay: "sha256:730b1adebcb8b2ee560c35a7804e905dc60a9d82959640a80d69db32c706285c",
  symbolicator: "sha256:ef1c1b6e2b72ebc425308aae1ac869f2f1c783e9a02aac0cdf19dd1c4937e820",
  taskbroker: "sha256:451c37d9f36f8840225207cc5887a1900fc51dd3b5dd87ba508b91039e443f2f",
  vroom: "sha256:fdb946c089975fe505343d4428b2e2123704cac3ce7ee52eda4ec897a4abaf23",
  "uptime-checker": "sha256:2b8a742c14269a6913a38e64f78be1ad60f6b1724882ed463b2705acd0169eb5",
  launchpad: "sha256:f4189fc8552963012b49296e95981b907821ee059365680c0da9be6c73dacc9a",
};
const getsentry = (name: string) => `ghcr.io/getsentry/${name}:${VERSION}@${DIGESTS[name]}`;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "sentry" });
const cache = redis("redis");
const mc = memcached("memcached");
const ch = clickhouse("clickhouse", { sizeGb: 20, configFile: file("clickhouse.xml"), env: { MAX_MEMORY_USAGE_RATIO: "0.3" } });
const kf = kafka("kafka", {
  sizeGb: 10,
  env: {
    KAFKA_LOG_RETENTION_HOURS: "3",
    KAFKA_MESSAGE_MAX_BYTES: "50000000",
    KAFKA_MAX_REQUEST_SIZE: "50000000",
  },
});
const s3 = seaweedfs("s3", { sizeGb: 20 });

const pgbouncer = service("pgbouncer", {
  image: "edoburu/pgbouncer:v1.26.1-p0@sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624",
  healthcheck: { command: `PGPASSWORD="$DB_PASSWORD" psql -h 127.0.0.1 -p 5432 -U "$DB_USER" -d "$DB_NAME" -tA -c "select 1" >/dev/null` },
  env: {
    DB_HOST: db.env.PGHOST!,
    DB_PORT: db.env.PGPORT!,
    DB_USER: db.env.PGUSER!,
    DB_PASSWORD: db.env.PGPASSWORD!,
    DB_NAME: db.env.PGDATABASE!,
    AUTH_TYPE: "scram-sha-256",
    POOL_MODE: "transaction",
    MAX_CLIENT_CONN: "10000",
    LISTEN_PORT: "5432",
    PGBOUNCER_HOST: { value: "${{ PLOYZ_PRIVATE_DOMAIN }}", exported: true },
  },
});

const SENTRY_IMAGE = getsentry("sentry");
const SNUBA_IMAGE = getsentry("snuba");

const heartbeat = (path = "/tmp/health.txt"): TemplateHealthcheck => ({
  command: `python3 -c "import os,sys,time; sys.exit(0 if time.time() - os.path.getmtime('${path}') < 120 else 1)"`,
  timeoutSeconds: 300,
});

const sentryEnv = (): Record<string, string> => ({
  SENTRY_CONF: "/etc/sentry",
  SENTRY_SYSTEM_SECRET_KEY: ref("web", "SENTRY_SECRET_KEY"),
  SENTRY_INTERNAL_URL_PREFIX: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000",
  SENTRY_DB_HOST: ref("pgbouncer", "PGBOUNCER_HOST"),
  SENTRY_DB_PORT: "5432",
  SENTRY_DB_USER: db.env.PGUSER!,
  SENTRY_DB_PASSWORD: db.env.PGPASSWORD!,
  SENTRY_DB_NAME: db.env.PGDATABASE!,
  SENTRY_REDIS_HOST: cache.env.REDISHOST!,
  SENTRY_REDIS_PORT: cache.env.REDISPORT!,
  SENTRY_REDIS_PASSWORD: cache.env.REDISPASSWORD!,
  SENTRY_MEMCACHED: `${mc.env.MEMCACHED_HOST}:${mc.env.MEMCACHED_PORT}`,
  SENTRY_KAFKA_BROKERS: kf.env.KAFKA_BROKERS!,
  SENTRY_S3_ENDPOINT: s3.env.S3_ENDPOINT!,
  SENTRY_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID!,
  SENTRY_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY!,
  SENTRY_SYMBOLICATOR_URL: "http://${{ symbolicator.PLOYZ_PRIVATE_DOMAIN }}:3021",
  SENTRY_UPTIME_CHECKER: "${{ uptime-checker.PLOYZ_PRIVATE_DOMAIN }}:12345",
  SNUBA: "http://${{ snuba-api.PLOYZ_PRIVATE_DOMAIN }}:1218",
  VROOM: "http://${{ vroom.PLOYZ_PRIVATE_DOMAIN }}:8085",
  SENTRY_EVENT_RETENTION_DAYS: "90",
  COMPOSE_PROFILES: "feature-complete",
});

const snubaEnv = (): Record<string, string> => ({
  SNUBA_SETTINGS: "self_hosted",
  CLICKHOUSE_HOST: ch.env.CLICKHOUSE_HOST!,
  CLICKHOUSE_PORT: ch.env.CLICKHOUSE_PORT!,
  CLICKHOUSE_HTTP_PORT: ch.env.CLICKHOUSE_HTTP_PORT!,
  CLICKHOUSE_USER: ch.env.CLICKHOUSE_USER!,
  CLICKHOUSE_PASSWORD: ch.env.CLICKHOUSE_PASSWORD!,
  DEFAULT_BROKERS: kf.env.KAFKA_BROKERS!,
  REDIS_HOST: cache.env.REDISHOST!,
  REDIS_PORT: cache.env.REDISPORT!,
  REDIS_PASSWORD: cache.env.REDISPASSWORD!,
  SENTRY_EVENT_RETENTION_DAYS: "90",
});

const consumer = (key: string, args: string): CheckedService =>
  service(key, {
    image: SENTRY_IMAGE,
    startCommand: `sentry run consumer ${args} --auto-offset-reset=earliest --no-strict-offset-reset --healthcheck-file-path /tmp/health.txt --max-poll-interval-ms 300000`,
    healthcheck: heartbeat(),
    env: sentryEnv(),
  });

const sentryConsumers: CheckedService[] = [
  consumer("events-consumer", "ingest-events --consumer-group ingest-consumer"),
  consumer("attachments-consumer", "ingest-attachments --consumer-group ingest-consumer"),
  consumer("transactions-consumer", "ingest-transactions --consumer-group ingest-consumer"),
  consumer("metrics-consumer", "ingest-metrics --consumer-group metrics-consumer"),
  consumer("ingest-occurrences", "ingest-occurrences --consumer-group ingest-occurrences"),
  consumer("ingest-monitors", "ingest-monitors --consumer-group ingest-monitors"),
  consumer("ingest-feedback-events", "ingest-feedback-events --consumer-group ingest-feedback"),
  consumer("monitors-clock-tick", "monitors-clock-tick --consumer-group monitors-clock-tick"),
  consumer("monitors-clock-tasks", "monitors-clock-tasks --consumer-group monitors-clock-tasks"),
  consumer("uptime-results", "uptime-results --consumer-group uptime-results"),
  consumer("process-spans", "process-spans --consumer-group process-spans"),
  consumer("post-process-forwarder-errors", "post-process-forwarder-errors --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-commit-log --synchronize-commit-group=snuba-consumers"),
  consumer("post-process-forwarder-transactions", "post-process-forwarder-transactions --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-transactions-commit-log --synchronize-commit-group transactions_group"),
  consumer("post-process-forwarder-issue-platform", "post-process-forwarder-issue-platform --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-generic-events-commit-log --synchronize-commit-group generic_events_group"),
];

const snuba = (key: string, args: string): CheckedService =>
  // Snuba's image has no shell, so a command health check can't run; its consumers have no HTTP endpoint.
  ({ ...service(key, { image: SNUBA_IMAGE, startCommand: `snuba ${args}`, healthcheck: { command: "true" }, env: snubaEnv() }), healthcheck: undefined }) as unknown as CheckedService;

const rust = (storage: string, group: string, extra = "") =>
  `rust-consumer --storage ${storage} --consumer-group ${group} --max-batch-time-ms 750 --no-strict-offset-reset --health-check-file /tmp/health.txt --max-poll-interval-ms 300000 ${extra}`.trim();
const subs = (dataset: string, entities: string, group: string, followed: string) =>
  `subscriptions-scheduler-executor --dataset ${dataset} ${entities} --auto-offset-reset=latest --no-strict-offset-reset --consumer-group=${group} --followed-consumer-group=${followed} --schedule-ttl=60 --stale-threshold-seconds=900 --health-check-file /tmp/health.txt`;

const snubaConsumers: CheckedService[] = [
  snuba("snuba-errors-consumer", rust("errors", "snuba-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-outcomes-consumer", rust("outcomes_raw", "snuba-consumers", "--auto-offset-reset=earliest")),
  snuba("snuba-outcomes-billing-consumer", rust("outcomes_raw", "snuba-consumers", "--auto-offset-reset=earliest --raw-events-topic outcomes-billing")),
  snuba("snuba-group-attributes-consumer", rust("group_attributes", "snuba-group-attributes-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-replacer", "replacer --storage errors --auto-offset-reset=latest --no-strict-offset-reset --health-check-file /tmp/health.txt --max-poll-interval-ms 300000"),
  snuba("snuba-subscription-consumer-events", subs("events", "--entity events", "snuba-events-subscriptions-consumers", "snuba-consumers")),
  snuba("snuba-transactions-consumer", rust("transactions", "transactions_group", "--auto-offset-reset=latest")),
  snuba("snuba-replays-consumer", rust("replays", "snuba-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-issue-occurrence-consumer", rust("search_issues", "generic_events_group", "--auto-offset-reset=latest")),
  snuba("snuba-metrics-consumer", rust("metrics_raw", "snuba-metrics-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-subscription-consumer-transactions", subs("transactions", "--entity transactions", "snuba-transactions-subscriptions-consumers", "transactions_group")),
  snuba("snuba-subscription-consumer-metrics", subs("metrics", "--entity metrics_sets --entity metrics_counters", "snuba-metrics-subscriptions-consumers", "snuba-metrics-consumers")),
  snuba("snuba-subscription-consumer-eap-items", subs("events_analytics_platform", "--entity eap_items", "snuba-eap-items-subscriptions-consumers", "eap_items_group")),
  snuba("snuba-profiling-profiles-consumer", rust("profiles", "snuba-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-profiling-functions-consumer", rust("functions_raw", "snuba-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-profiling-profile-chunks-consumer", rust("profile_chunks", "snuba-consumers", "--auto-offset-reset=latest")),
  snuba("snuba-eap-items-consumer", rust("eap_items", "eap_items_group", "--auto-offset-reset=latest --use-rust-processor")),
  snuba("snuba-outcomes-accepted-consumer", "accepted-outcomes-consumer --storage eap_items --consumer-group accepted_outcomes --auto-offset-reset=earliest --max-batch-time-ms 750 --no-strict-offset-reset --accepted-outcomes-topic outcomes-billing --max-poll-interval-ms 300000"),
];

const snubaApi = service("snuba-api", {
  image: SNUBA_IMAGE,
  startCommand: "snuba api",
  healthcheck: { path: "/health", timeoutSeconds: 120 },
  env: { ...snubaEnv(), PORT: "1218" },
});

// Snuba's image has no shell, and a pre-deploy hook always runs through /bin/sh, so its
// migrations run as a service that exits when they finish.
const snubaBootstrap = {
  ...service("snuba-bootstrap", {
    image: SNUBA_IMAGE,
    startCommand: "snuba bootstrap --force",
    restartPolicy: "on-failure",
    healthcheck: { command: "true" },
    env: snubaEnv(),
  }),
  healthcheck: undefined,
} as unknown as CheckedService;

const web = service("web", {
  image: SENTRY_IMAGE,
  startCommand: "sentry run web",
  preDeployCommand: `sh -c 'python3 /etc/sentry/ployz_bootstrap.py && sentry upgrade --noinput --create-kafka-topics && (sentry createuser --email "$SENTRY_ADMIN_EMAIL" --password "$SENTRY_ADMIN_PASSWORD" --superuser --no-input || true)'`,
  healthcheck: { path: "/_health/", timeoutSeconds: 300 },
  env: {
    ...sentryEnv(),
    SENTRY_SYSTEM_SECRET_KEY: "${{ SENTRY_SECRET_KEY }}",
    SENTRY_INTERNAL_URL_PREFIX: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:9000",
    SENTRY_SECRET_KEY: { value: secret(50, "a-z0-9@#%^&*(_=+)"), secret: true },
    SENTRY_ADMIN_EMAIL: inputRef("adminEmail"),
    SENTRY_ADMIN_PASSWORD: inputRef("adminPassword"),
    PORT: "9000",
  },
});

const sentryWorker = (key: string, command: string, healthcheck: TemplateHealthcheck): CheckedService =>
  service(key, { image: SENTRY_IMAGE, startCommand: command, healthcheck, env: sentryEnv() });

const taskbroker = service("taskbroker", {
  image: getsentry("taskbroker"),
  startCommand: "/opt/taskbroker -c /etc/taskbroker/config.yml",
  healthcheck: { command: "test -s /opt/sqlite/taskbroker-activations.sqlite" },
  env: {
    TASKBROKER_DB_PATH: "/opt/sqlite/taskbroker-activations.sqlite",
    TASKBROKER_KAFKA_CLUSTERS__DEFAULT__ADDRESS: kf.env.KAFKA_BROKERS!,
    TASKBROKER_HOST: { value: "${{ PLOYZ_PRIVATE_DOMAIN }}:50051", exported: true },
  },
});

const workers: CheckedService[] = [
  sentryWorker("taskworker", `sh -c 'exec sentry run taskworker --concurrency=4 --rpc-host="$TASKBROKER_HOST" --health-check-file-path=/tmp/health.txt --max-child-task-count=10000'`, heartbeat()),
  sentryWorker("taskscheduler", "sentry run taskworker-scheduler", { command: "true" }),
  sentryWorker("sentry-cleanup", `sh -c 'while true; do sentry cleanup --days "$SENTRY_EVENT_RETENTION_DAYS"; sleep 86400; done'`, { command: "true" }),
];
for (const w of workers) {
  if (w.key === "taskworker") w.env.TASKBROKER_HOST = { value: ref("taskbroker", "TASKBROKER_HOST") };
}

const relay = service("relay", {
  image: getsentry("relay"),
  startCommand: "/bin/relay run --config /etc/relay",
  healthcheck: { path: "/api/relay/healthcheck/ready/", timeoutSeconds: 120 },
  env: {
    PORT: "3000",
    RELAY_UPSTREAM: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000/",
    RELAY_KAFKA_BROKERS: kf.env.KAFKA_BROKERS!,
    RELAY_REDIS_URL: cache.env.REDIS_URL!,
    RELAY_ID: { value: inputRef("relayId") },
    RELAY_PUBLIC_KEY: { value: inputRef("relayPublicKey") },
    RELAY_SECRET_KEY: { value: inputRef("relaySecretKey") },
  },
});

const symbolicator = service("symbolicator", {
  image: getsentry("symbolicator"),
  startCommand: "/bin/symbolicator run -c /etc/symbolicator/config.yml",
  healthcheck: { path: "/healthcheck" },
  env: { PORT: "3021" },
});

const vroom = service("vroom", {
  image: getsentry("vroom"),
  healthcheck: { path: "/health" },
  env: {
    PORT: "8085",
    SENTRY_KAFKA_BROKERS_PROFILING: kf.env.KAFKA_BROKERS!,
    SENTRY_KAFKA_BROKERS_OCCURRENCES: kf.env.KAFKA_BROKERS!,
    SENTRY_SNUBA_HOST: "http://${{ snuba-api.PLOYZ_PRIVATE_DOMAIN }}:1218",
    SENTRY_BUCKET_PROFILES: `s3://profiles?region=us-east-1&endpoint=${s3.env.S3_ENDPOINT}&use_path_style=true&disable_https=true`,
    AWS_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID!,
    AWS_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY!,
  },
});

const uptimeChecker = service("uptime-checker", {
  image: getsentry("uptime-checker"),
  startCommand: "/usr/local/bin/uptime-checker run",
  healthcheck: { command: "nc -z 127.0.0.1 12345" },
  env: {
    UPTIME_CHECKER_RESULTS_KAFKA_CLUSTER: kf.env.KAFKA_BROKERS!,
    UPTIME_CHECKER_REDIS_HOST: cache.env.REDIS_URL!,
    UPTIME_CHECKER_ALLOW_INTERNAL_IPS: "false",
    UPTIME_CHECKER_FAILURE_RETRIES: "1",
  },
});

const launchpad = service("launchpad-taskworker", {
  image: getsentry("launchpad"),
  startCommand: "launchpad worker --verbose",
  healthcheck: heartbeat(),
  env: {
    KAFKA_BOOTSTRAP_SERVERS: kf.env.KAFKA_BROKERS!,
    LAUNCHPAD_ENV: "self-hosted",
    LAUNCHPAD_WORKER_CONCURRENCY: "4",
    LAUNCHPAD_WORKER_HEALTH_CHECK_FILE_PATH: "/tmp/health.txt",
    LAUNCHPAD_WORKER_RPC_HOST: ref("taskbroker", "TASKBROKER_HOST"),
    SENTRY_BASE_URL: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000",
  },
});

const nginx = service("nginx", {
  image: "nginx:1.31-alpine",
  template: { id: "sentry", version: 1 },
  healthcheck: { path: "/_health/", timeoutSeconds: 120 },
  public: { port: 80 },
  env: {
    PORT: "80",
    NGINX_ENVSUBST_OUTPUT_DIR: "/etc/nginx",
    SENTRY_RELAY_HOST: "${{ relay.PLOYZ_PRIVATE_DOMAIN }}",
    SENTRY_WEB_HOST: "${{ web.PLOYZ_PRIVATE_DOMAIN }}",
  },
});

const sentryServices = [web, ...workers, ...sentryConsumers];
const sentryMounts = sentryServices.map((s) => ({ service: s.key, path: "/etc/sentry" }));

export default template({
  id: "sentry",
  version: 1,
  appVersion: VERSION,
  name: "Sentry",
  description: "Self-hosted Sentry: error tracking, performance, profiling, replays, crons and uptime, with S3 storage.",
  category: "observability",
  icon: "sentry",
  inputs: [
    input.string("adminEmail", { label: "Admin email", hint: "Your Sentry sign-in.", required: true }),
    input.secret("adminPassword", { label: "Admin password", hint: "Your Sentry sign-in password." }),
    input.string("relayId", { label: "Relay ID", required: true }),
    input.secret("relayPublicKey", { label: "Relay public key" }),
    input.secret("relaySecretKey", { label: "Relay secret key" }),
  ],
  services: [
    nginx,
    web,
    relay,
    ...workers,
    ...sentryConsumers,
    snubaApi,
    snubaBootstrap,
    ...snubaConsumers,
    symbolicator,
    vroom,
    uptimeChecker,
    launchpad,
    taskbroker,
    pgbouncer,
    db.service,
    cache.service,
    mc.service,
    ch.service,
    kf.service,
    s3.service,
  ],
  volumes: [
    db.volume,
    cache.volume,
    ...ch.volumes,
    ...kf.volumes,
    ...s3.volumes,
    volume("taskbroker-data", [{ service: "taskbroker", path: "/opt/sqlite" }], { sizeGb: 2 }),
  ],
  configs: [
    ...ch.configs,
    config(
      "sentry-config",
      [
        { name: "sentry.conf.py", content: file("sentry.conf.py") },
        { name: "config.yml", content: file("config.yml") },
        { name: "ployz_bootstrap.py", content: file("ployz_bootstrap.py") },
        { name: "sentry_nodestore_s3/__init__.py", content: file("sentry_nodestore_s3/__init__.py") },
        { name: "sentry_nodestore_s3/backend.py", content: file("sentry_nodestore_s3/backend.py") },
      ],
      sentryMounts,
    ),
    config(
      "relay-config",
      [
        { name: "config.yml", content: file("relay.yml") },
        { name: "credentials.json", content: file("relay-credentials.json") },
      ],
      [{ service: "relay", path: "/etc/relay" }],
    ),
    config("symbolicator-config", [{ name: "config.yml", content: file("symbolicator.yml") }], [{ service: "symbolicator", path: "/etc/symbolicator" }]),
    config("taskbroker-config", [{ name: "config.yml", content: file("taskbroker.yml") }], [{ service: "taskbroker", path: "/etc/taskbroker" }]),
    config("nginx-config", [{ name: "nginx.conf.template", content: file("nginx.conf.template") }], [{ service: "nginx", path: "/etc/nginx/templates" }]),
  ],
  groups: [
    group("Sentry", ["nginx", "web", "relay", ...workers.map((w) => w.key), "symbolicator", "vroom", "uptime-checker", "launchpad-taskworker", "taskbroker"]),
    group("Sentry consumers", sentryConsumers.map((c) => c.key)),
    group("Snuba", ["snuba-api", "snuba-bootstrap", ...snubaConsumers.map((c) => c.key)]),
    group("Data", ["postgres", "pgbouncer", "redis", "memcached", "clickhouse", "kafka", "s3"]),
  ],
});
