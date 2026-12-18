import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import {
  clickhouse,
  config,
  group,
  hex,
  input,
  inputRef,
  kafka,
  keypair,
  memcached,
  postgres,
  redis,
  ref,
  secret,
  rustfs,
  service,
  template,
  uuid,
  variants,
  volume,
  type CheckedService,
  type EnvInput,
  type TemplateHealthcheck,
  type TemplateSpec,
} from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["sentry", "error-tracking", "observability", "apm", "performance", "session-replay", "profiling", "crons", "clickhouse", "kafka"],
  website: "https://sentry.io",
  repository: "https://github.com/getsentry/self-hosted",
  docs: "https://develop.sentry.dev/self-hosted/",
  author: "getployz",
  primaryKeyword: "sentry self hosted",
  secondaryKeywords: [
    "self host sentry",
    "sentry docker",
    "sentry docker compose",
    "sentry on premise",
    "deploy sentry",
    "self hosted error tracking",
  ],
  title: "Self-host Sentry: error tracking and performance on your server",
  summary: "Run self-hosted Sentry on a server you rent: errors, issues and alerts, with performance, replays, profiling and crons in the Full build.",
  about: "Sentry is the error tracker most teams already know. Its SDKs for JavaScript, Python, Go, Java, Ruby, PHP, mobile and dozens more catch exceptions and crashes, group them into issues with stack traces, breadcrumbs and the release that introduced them, and alert you when something new breaks. The full build adds performance tracing, session replay, profiling, cron and uptime monitors and user feedback.\n\nThis template runs the same containers as Sentry's own self-hosted Docker Compose release, split into Ployz services: Sentry's web app and workers, Relay for ingestion, Snuba on ClickHouse for search, Kafka, PostgreSQL, Redis and Memcached, with attachments, event payloads and profiles in a bundled S3 store so the Sentry services keep no volume. Pick **Errors only** for a lighter install, or **Full** for every feature. You choose your admin email and password at install, and Sentry's own setup screen opens on the first sign-in.",
  replaces: [
    {
      name: "Sentry Team",
      url: "https://sentry.io/pricing/",
      price: "$26 a month billed yearly, or $29 monthly, for 50,000 errors",
    },
    {
      name: "Sentry Business",
      url: "https://sentry.io/pricing/",
      price: "$80 a month billed yearly, or $89 monthly",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 16,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 31,
    note: "A Hetzner CX43 (8 vCPU, 16 GB memory, 160 GB disk) is €26.49 a month before VAT, as listed on 16 December 2026. The Full build wants 32 GB, such as a CX53.",
  },
  firstSteps: [
    "Open your Sentry address, shown on the sentry service in the dashboard, once the deploy finishes. The first deploy sets up PostgreSQL, ClickHouse and Kafka before Sentry starts, which takes several minutes.",
    "Sign in with the email and password you chose at install. Sentry opens its own **Welcome to Sentry** setup screen with your address already filled in as the Root URL: pick whether to share usage statistics and choose **Continue**.",
    "Under **Projects**, choose **Create Project**, pick your app's platform and choose **Create Project**. Sentry shows the SDK setup for that platform with the project's DSN.",
    "Add the Sentry SDK to your app with that DSN and raise a test error, such as `sentry_sdk.capture_exception(Exception(\"hello\"))`. It shows up under **Issues** within seconds.",
  ],
  faqs: [
    {
      q: "Is self-hosted Sentry free?",
      a: "Yes. Self-hosted Sentry is free to run under the Functional Source License, which turns into Apache 2.0 two years after each release, with no limit on events, users or projects. You pay only for the server. What the license doesn't allow is selling Sentry as a hosted service to others.",
    },
    {
      q: "What's the difference between Errors only and Full?",
      a: "They're the two profiles of Sentry's own self-hosted release. **Errors only** runs what error tracking needs: issues, stack traces, releases, sourcemaps, alerts and attachments, in about 25 services. **Full** adds performance tracing, session replay, profiling, cron and uptime monitors, user feedback and their consumers, about 50 services, and needs roughly twice the memory. Both use the same databases and service names, so you can start with Errors only and add the rest later.",
    },
    {
      q: "How big a server does Sentry need?",
      a: "More than most templates. Sentry's own docs ask for 4 CPUs and 16 GB of memory, and that's the floor for Errors only. On our test servers Errors only used about 8 GB at idle and Full about 15 GB, so give Full 32 GB. Plan on at least 80 GB of disk: ClickHouse, Kafka and the S3 store hold your events.",
    },
    {
      q: "Sentry, GlitchTip or Bugsink: which should I pick?",
      a: "All three take events from the official Sentry SDKs. Pick self-hosted Sentry when you want the real thing: the same UI, search, performance, replays and integrations as sentry.io. Pick [GlitchTip](/templates/glitchtip) when you need error tracking on a small server: it runs as one service with PostgreSQL and Redis in about 1 GB of memory, without replays or profiling.",
    },
    {
      q: "Who can open my Sentry?",
      a: "Anyone with the address reaches Sentry's own sign-in, and your apps send events to the same address with their project's DSN. Sentry keeps its own accounts, so there's no Ployz login in front of it. Sign-up is off: the only account is the admin made from your install inputs, and you add teammates by invitation.",
    },
    {
      q: "How do I add teammates?",
      a: "Invitations go out by email, so set up email first (see below). Then invite them under **Settings** → **Members**. Each one sets a password from the link in the email.",
    },
    {
      q: "Why don't alert and invite emails arrive?",
      a: "The template doesn't set up email, so Sentry drops every email instead of sending it, and doesn't write it to its logs. To send mail, set `SENTRY_MAIL_BACKEND` to `smtp`, and `SENTRY_MAIL_HOST`, `SENTRY_SMTP_HOST`, `SENTRY_SMTP_PORT`, `SENTRY_SMTP_USER`, a Sealed `SENTRY_SMTP_PASSWORD` and `SENTRY_SMTP_USE_TLS` on the web and taskworker services, then deploy. Slack, Discord and webhook alerts work without email.",
    },
    {
      q: "I forgot my password. How do I get back in?",
      a: "Sentry sends password-reset emails only once email is set up (see above), so set it up, then use **Lost your password?** on the sign-in page. Changing the password you chose at install doesn't help: it's only used to create your account, and never changes an existing one.",
    },
    {
      q: "Where does Sentry keep my data?",
      a: "Users, projects, issues and settings are in PostgreSQL. Searchable event data is in ClickHouse, and the full event payloads, attachments, debug files and profiles are in the S3 store. Kafka queues events between Relay and the consumers, and Redis holds caches and rate limits. Each keeps its own volume. Sentry deletes events older than 90 days, set by `SENTRY_EVENT_RETENTION_DAYS`. None of the Sentry services keep a volume, so you can move them between servers.",
    },
    {
      q: "How is this different from Sentry's Docker Compose release?",
      a: "It runs the same Sentry release, images and commands as getsentry/self-hosted's docker-compose.yml, with event payloads and profiles in an S3 store as upstream does (RustFS here, SeaweedFS upstream), but without its install script. Ployz generates the secret key, Relay's keypair and every database password, runs Sentry's and Snuba's migrations as pre-deploy steps on each deploy, creates your admin, and puts Sentry on HTTPS at its own address. It leaves out upstream's PgBouncer and SMTP relay, and uses Redis where upstream uses Valkey.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 6449,
    services: {
      sentry: 15,
      web: 1069,
      relay: 81,
      taskworker: 1204,
      taskscheduler: 258,
      cleanup: 1,
      "events-consumer": 452,
      "attachments-consumer": 665,
      "post-process-forwarder-errors": 451,
      "snuba-api": 322,
      "snuba-errors-consumer": 150,
      "snuba-outcomes-consumer": 143,
      "snuba-outcomes-billing-consumer": 37,
      "snuba-group-attributes-consumer": 100,
      "snuba-replacer": 236,
      "snuba-subscription-consumer-events": 84,
      "snuba-subscription-consumer-eap-items": 71,
      symbolicator: 33,
      taskbroker: 26,
      postgres: 107,
      redis: 5,
      memcached: 17,
      clickhouse: 191,
      kafka: 707,
      s3: 24,
    },
    diskMb: 30,
  },
  license: "FSL-1.1-ALv2",
  licenseNote: "Sentry's Functional Source License is source-available, not OSI open source: you may not offer it as a competing service, and each release turns Apache 2.0 after two years.",
  pairsWith: [
    "glitchtip",
    "grafana",
    "uptime-kuma",
  ],
};

const VERSION = "26.11.0";
const getsentry = (name: string) => `ghcr.io/getsentry/${name}:${VERSION}`;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");
const SENTRY_IMAGE = getsentry("sentry");
const SNUBA_IMAGE = getsentry("snuba");
const HEALTH_FILE = "/tmp/health.txt";

/** Sentry's, Snuba's and Launchpad's consumers touch a file on every poll; it goes stale when they stop polling. */
const heartbeat: TemplateHealthcheck = {
  command: ["python3", "-c", `import os,sys,time; sys.exit(0 if time.time() - os.path.getmtime("${HEALTH_FILE}") < 120 else 1)`],
  timeoutSeconds: 300,
};

/** Sentry's scheduler and cleanup loop have no health signal, so the check reads that their process is still the container's. */
const running = (command: string): TemplateHealthcheck => ({
  command: ["python3", "-c", `import sys; sys.exit(0 if b"${command}" in open("/proc/1/cmdline","rb").read() else 1)`],
});

function sentry(full: boolean): TemplateSpec {
  const db = postgres("postgres", { database: "sentry", settings: { max_connections: "400" } });
  const cache = redis("redis");
  const mc = memcached("memcached");
  const ch = clickhouse("clickhouse", { sizeGb: 20, configFile: file("clickhouse.xml"), env: { MAX_MEMORY_USAGE_RATIO: "0.3" } });
  const kf = kafka("kafka", {
    sizeGb: 10,
    env: {
      KAFKA_LOG_RETENTION_HOURS: "24",
      KAFKA_MESSAGE_MAX_BYTES: "50000000",
      KAFKA_MAX_REQUEST_SIZE: "50000000",
    },
  });
  const s3 = rustfs("s3", { sizeGb: 20, buckets: "nodestore,files,profiles" });

  const sentryEnv: Record<string, EnvInput> = {
    SENTRY_CONF: "/etc/sentry",
    SENTRY_SYSTEM_SECRET_KEY: ref("web", "SENTRY_SECRET_KEY"),
    SENTRY_INTERNAL_URL_PREFIX: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000",
    SENTRY_DB_HOST: db.env.PGHOST,
    SENTRY_DB_PORT: db.env.PGPORT,
    SENTRY_DB_USER: db.env.PGUSER,
    SENTRY_DB_PASSWORD: db.env.PGPASSWORD,
    SENTRY_DB_NAME: db.env.PGDATABASE,
    SENTRY_REDIS_HOST: cache.env.REDISHOST,
    SENTRY_REDIS_PORT: cache.env.REDISPORT,
    SENTRY_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    SENTRY_MEMCACHED: `${mc.env.MEMCACHED_HOST}:${mc.env.MEMCACHED_PORT}`,
    SENTRY_KAFKA_BROKERS: kf.env.KAFKA_BROKERS,
    SENTRY_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    SENTRY_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    SENTRY_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    SENTRY_SYMBOLICATOR_URL: "http://${{ symbolicator.PLOYZ_PRIVATE_DOMAIN }}:3021",
    SNUBA: "http://${{ snuba-api.PLOYZ_PRIVATE_DOMAIN }}:1218",
    ...(full
      ? {
          SENTRY_UPTIME_CHECKER: "${{ uptime-checker.PLOYZ_PRIVATE_DOMAIN }}:12345",
          LAUNCHPAD_RPC_SHARED_SECRET: ref("web", "LAUNCHPAD_RPC_SHARED_SECRET"),
          VROOM: "http://${{ vroom.PLOYZ_PRIVATE_DOMAIN }}:8085",
        }
      : {}),
    SENTRY_EVENT_RETENTION_DAYS: "90",
    SENTRY_MAIL_BACKEND: "dummy",
    COMPOSE_PROFILES: full ? "feature-complete" : "errors-only",
  };

  const snubaEnv: Record<string, EnvInput> = {
    SNUBA_SETTINGS: "self_hosted",
    CLICKHOUSE_HOST: ch.env.CLICKHOUSE_HOST,
    CLICKHOUSE_PORT: ch.env.CLICKHOUSE_PORT,
    CLICKHOUSE_HTTP_PORT: ch.env.CLICKHOUSE_HTTP_PORT,
    CLICKHOUSE_USER: ch.env.CLICKHOUSE_USER,
    CLICKHOUSE_PASSWORD: ch.env.CLICKHOUSE_PASSWORD,
    DEFAULT_BROKERS: kf.env.KAFKA_BROKERS,
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    SENTRY_EVENT_RETENTION_DAYS: "90",
  };

  const consumer = (key: string, args: string): CheckedService =>
    service(key, {
      image: SENTRY_IMAGE,
      startCommand: `run consumer ${args} --auto-offset-reset=earliest --no-strict-offset-reset --healthcheck-file-path ${HEALTH_FILE} --max-poll-interval-ms 300000`,
      healthcheck: heartbeat,
      after: ["web"],
      env: sentryEnv,
    });

  const sentryConsumers: CheckedService[] = [
    consumer("events-consumer", "ingest-events --consumer-group ingest-consumer"),
    consumer("attachments-consumer", "ingest-attachments --consumer-group ingest-consumer"),
    consumer(
      "post-process-forwarder-errors",
      "post-process-forwarder-errors --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-commit-log --synchronize-commit-group=snuba-consumers",
    ),
    ...(full
      ? [
          consumer("transactions-consumer", "ingest-transactions --consumer-group ingest-consumer"),
          consumer("metrics-consumer", "ingest-metrics --consumer-group metrics-consumer"),
          consumer("ingest-occurrences", "ingest-occurrences --consumer-group ingest-occurrences"),
          consumer("ingest-monitors", "ingest-monitors --consumer-group ingest-monitors"),
          consumer("ingest-feedback-events", "ingest-feedback-events --consumer-group ingest-feedback"),
          consumer("process-spans", "process-spans --consumer-group process-spans"),
          consumer("monitors-clock-tick", "monitors-clock-tick --consumer-group monitors-clock-tick"),
          consumer("monitors-clock-tasks", "monitors-clock-tasks --consumer-group monitors-clock-tasks"),
          consumer("uptime-results", "uptime-results --consumer-group uptime-results"),
          consumer(
            "post-process-forwarder-transactions",
            "post-process-forwarder-transactions --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-transactions-commit-log --synchronize-commit-group transactions_group",
          ),
          consumer(
            "post-process-forwarder-issue-platform",
            "post-process-forwarder-issue-platform --consumer-group post-process-forwarder --synchronize-commit-log-topic=snuba-generic-events-commit-log --synchronize-commit-group generic_events_group",
          ),
        ]
      : []),
  ];

  const snuba = (key: string, args: string): CheckedService =>
    service(key, { image: SNUBA_IMAGE, startCommand: args, healthcheck: heartbeat, after: ["snuba-api"], env: snubaEnv });
  const rust = (storage: string, group: string, extra: string) =>
    `rust-consumer --storage ${storage} --consumer-group ${group} ${extra} --no-strict-offset-reset --health-check-file ${HEALTH_FILE} --max-poll-interval-ms 300000`;
  const subscriptions = (dataset: string, entities: string, group: string, followed: string) =>
    `subscriptions-scheduler-executor --dataset ${dataset} ${entities} --auto-offset-reset=latest --no-strict-offset-reset --consumer-group=${group} --followed-consumer-group=${followed} --schedule-ttl=60 --stale-threshold-seconds=900 --health-check-file ${HEALTH_FILE}`;
  const latest = (ms = 750) => `--auto-offset-reset=latest --max-batch-time-ms ${ms}`;
  const earliest = "--auto-offset-reset=earliest --max-batch-time-ms 750";

  const snubaConsumers: CheckedService[] = [
    snuba("snuba-errors-consumer", rust("errors", "snuba-consumers", latest())),
    snuba("snuba-outcomes-consumer", rust("outcomes_raw", "snuba-consumers", earliest)),
    snuba("snuba-outcomes-billing-consumer", rust("outcomes_raw", "snuba-consumers", `${earliest} --raw-events-topic outcomes-billing`)),
    snuba("snuba-group-attributes-consumer", rust("group_attributes", "snuba-group-attributes-consumers", latest())),
    snuba("snuba-replacer", `replacer --storage errors --auto-offset-reset=latest --no-strict-offset-reset --health-check-file ${HEALTH_FILE} --max-poll-interval-ms 300000`),
    snuba("snuba-subscription-consumer-events", subscriptions("events", "--entity events", "snuba-events-subscriptions-consumers", "snuba-consumers")),
    snuba(
      "snuba-subscription-consumer-eap-items",
      subscriptions("events_analytics_platform", "--entity eap_items", "snuba-eap-items-subscriptions-consumers", "eap_items_group"),
    ),
    ...(full
      ? [
          snuba(
            "snuba-outcomes-accepted-consumer",
            `accepted-outcomes-consumer --storage eap_items --consumer-group accepted_outcomes ${earliest} --no-strict-offset-reset --accepted-outcomes-topic outcomes-billing --health-check-file ${HEALTH_FILE} --max-poll-interval-ms 300000`,
          ),
          snuba("snuba-transactions-consumer", rust("transactions", "transactions_group", latest())),
          snuba("snuba-replays-consumer", rust("replays", "snuba-consumers", latest())),
          snuba("snuba-issue-occurrence-consumer", rust("search_issues", "generic_events_group", latest())),
          snuba("snuba-metrics-consumer", rust("metrics_raw", "snuba-metrics-consumers", latest())),
          snuba(
            "snuba-subscription-consumer-transactions",
            subscriptions("transactions", "--entity transactions", "snuba-transactions-subscriptions-consumers", "transactions_group"),
          ),
          snuba(
            "snuba-subscription-consumer-metrics",
            subscriptions("metrics", "--entity metrics_sets --entity metrics_counters", "snuba-metrics-subscriptions-consumers", "snuba-metrics-consumers"),
          ),
          snuba("snuba-profiling-profiles-consumer", rust("profiles", "snuba-consumers", latest(1000))),
          snuba("snuba-profiling-functions-consumer", rust("functions_raw", "snuba-consumers", latest(1000))),
          snuba("snuba-profiling-profile-chunks-consumer", rust("profile_chunks", "snuba-consumers", latest(1000))),
          snuba("snuba-eap-items-consumer", rust("eap_items", "eap_items_group", `${latest(1000)} --use-rust-processor`)),
        ]
      : []),
  ];

  const snubaApi = service("snuba-api", {
    image: SNUBA_IMAGE,
    startCommand: "api",
    preDeployCommand: ["snuba", "bootstrap", "--force"],
    preDeployTimeout: 1800,
    healthcheck: { path: "/health", port: 1218, timeoutSeconds: 120 },
    env: { ...snubaEnv },
  });

  const web = service("web", {
    image: SENTRY_IMAGE,
    startCommand: "run web",
    preDeployCommand: `python3 /etc/sentry/s3_lifecycle.py && sentry upgrade --noinput --create-kafka-topics && sentry createuser --email "$SENTRY_ADMIN_EMAIL" --password "$SENTRY_ADMIN_PASSWORD" --superuser --no-input`,
    preDeployTimeout: 1800,
    healthcheck: { path: "/_health/", port: 9000, timeoutSeconds: 300 },
    after: ["snuba-api"],
    env: {
      ...sentryEnv,
      SENTRY_SYSTEM_SECRET_KEY: "${{ SENTRY_SECRET_KEY }}",
      SENTRY_INTERNAL_URL_PREFIX: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:9000",
      SENTRY_SECRET_KEY: { value: secret(50, "a-z0-9@#%^&*(_=+)"), secret: true },
      ...(full ? { LAUNCHPAD_RPC_SHARED_SECRET: hex(32) } : {}),
      SENTRY_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
      SENTRY_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    },
  });

  const taskbroker = service("taskbroker", {
    image: getsentry("taskbroker"),
    startCommand: "/opt/taskbroker -c /etc/taskbroker/config.yml",
    healthcheck: { command: "test -s /opt/sqlite/taskbroker-activations.sqlite", timeoutSeconds: 300 },
    after: ["web"],
    env: {
      TASKBROKER_DB_PATH: "/opt/sqlite/taskbroker-activations.sqlite",
      TASKBROKER_KAFKA_CLUSTERS__DEFAULT__ADDRESS: kf.env.KAFKA_BROKERS,
      TASKBROKER_HOST: { value: "${{ PLOYZ_PRIVATE_DOMAIN }}:50051", exported: true },
    },
  });

  const workers: CheckedService[] = [
    service("taskworker", {
      image: SENTRY_IMAGE,
      startCommand: `sh -c 'exec sentry run taskworker --concurrency=4 --rpc-host="$TASKBROKER_HOST" --health-check-file-path=${HEALTH_FILE} --max-child-task-count=10000'`,
      healthcheck: heartbeat,
      after: ["web"],
      env: { ...sentryEnv, TASKBROKER_HOST: ref("taskbroker", "TASKBROKER_HOST") },
    }),
    service("taskscheduler", {
      image: SENTRY_IMAGE,
      startCommand: "run taskworker-scheduler",
      healthcheck: running("taskworker-scheduler"),
      after: ["web"],
      env: sentryEnv,
    }),
    service("cleanup", {
      image: SENTRY_IMAGE,
      replaceEntrypoint: true,
      startCommand: ["sh", "-c", `while true; do sleep 86400; sentry cleanup --days "$SENTRY_EVENT_RETENTION_DAYS"; done`],
      healthcheck: running("sleep 86400"),
      after: ["web"],
      env: sentryEnv,
    }),
  ];

  const relay = service("relay", {
    image: getsentry("relay"),
    startCommand: "run --config /etc/relay",
    healthcheck: { path: "/api/relay/healthcheck/ready/", port: 3000, timeoutSeconds: 300 },
    after: ["web"],
    env: {
      RELAY_UPSTREAM: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000/",
      RELAY_KAFKA_BROKERS: kf.env.KAFKA_BROKERS,
      RELAY_REDIS_URL: cache.env.REDIS_URL,
      RELAY_ID: uuid(),
      RELAY_SECRET_KEY: keypair("RELAY_PUBLIC_KEY"),
    },
  });

  const symbolicator = service("symbolicator", {
    image: getsentry("symbolicator"),
    startCommand: "run -c /etc/symbolicator/config.yml",
    healthcheck: { path: "/healthcheck", port: 3021 },
  });

  const featureServices: CheckedService[] = full
    ? [
        service("vroom", {
          image: getsentry("vroom"),
          healthcheck: { path: "/health", port: 8085 },
          env: {
            SENTRY_KAFKA_BROKERS_PROFILING: kf.env.KAFKA_BROKERS,
            SENTRY_KAFKA_BROKERS_OCCURRENCES: kf.env.KAFKA_BROKERS,
            SENTRY_SNUBA_HOST: "http://${{ snuba-api.PLOYZ_PRIVATE_DOMAIN }}:1218",
            SENTRY_BUCKET_PROFILES: `s3://profiles?region=us-east-1&endpoint=${s3.env.S3_ENDPOINT}&use_path_style=true&disable_https=true`,
            AWS_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
            AWS_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
          },
        }),
        service("uptime-checker", {
          image: getsentry("uptime-checker"),
          startCommand: "run",
          healthcheck: {
            command: `wget -q -S -O /dev/null --header "Content-Type: application/json" --post-data "{}" http://127.0.0.1:12345/validate_check 2>&1 | grep -q "HTTP/"`,
          },
          env: {
            UPTIME_CHECKER_RESULTS_KAFKA_CLUSTER: kf.env.KAFKA_BROKERS,
            UPTIME_CHECKER_REDIS_HOST: cache.env.REDIS_URL,
            UPTIME_CHECKER_ALLOW_INTERNAL_IPS: "false",
            UPTIME_CHECKER_FAILURE_RETRIES: "1",
          },
        }),
        service("launchpad-taskworker", {
          image: getsentry("launchpad"),
          startCommand: "worker --verbose",
          healthcheck: heartbeat,
          after: ["web"],
          env: {
            KAFKA_BOOTSTRAP_SERVERS: kf.env.KAFKA_BROKERS,
            LAUNCHPAD_ENV: "self-hosted",
            LAUNCHPAD_WORKER_CONCURRENCY: "4",
            LAUNCHPAD_WORKER_HEALTH_CHECK_FILE_PATH: HEALTH_FILE,
            LAUNCHPAD_WORKER_RPC_HOST: ref("taskbroker", "TASKBROKER_HOST"),
            LAUNCHPAD_RPC_SHARED_SECRET: ref("web", "LAUNCHPAD_RPC_SHARED_SECRET"),
            SENTRY_BASE_URL: "http://${{ web.PLOYZ_PRIVATE_DOMAIN }}:9000",
          },
        }),
      ]
    : [];

  const proxy = service("sentry", {
    image: "nginx:1.31-alpine",
    template: { id: "sentry", version: 6 },
    healthcheck: { path: "/_health/", port: 80, timeoutSeconds: 300 },
    public: { port: 80 },
    env: {
      NGINX_ENVSUBST_OUTPUT_DIR: "/etc/nginx",
      SENTRY_RELAY_HOST: "${{ relay.PLOYZ_PRIVATE_DOMAIN }}",
      SENTRY_WEB_HOST: "${{ web.PLOYZ_PRIVATE_DOMAIN }}",
    },
  });

  const sentryServices = [web, ...workers, ...sentryConsumers];
  const appKeys = ["sentry", "web", "relay", ...workers.map((w) => w.key), "symbolicator", "taskbroker", ...featureServices.map((s) => s.key)];

  return template({
    id: "sentry",
    version: 6,
    requires: ["uuid", "healthcheck_port"],
    appVersion: VERSION,
    name: "Sentry",
    description: "Self-hosted Sentry error tracking, with performance, replays, profiling and crons in the Full build.",
    category: "observability",
    icon: "sentry",
    inputs: [
      input.string("ADMIN_EMAIL", {
        label: "Your email",
        hint: "You sign in to Sentry with this email. Put your own: Sentry sends alerts to it once email is set up.",
        required: true,
        format: "email",
      }),
      input.secret("ADMIN_PASSWORD", {
        label: "Your password",
        hint: "Only used to create your account; change it later in Sentry under User settings.",
      }),
    ],
    services: [
      proxy,
      web,
      relay,
      ...workers,
      ...sentryConsumers,
      snubaApi,
      ...snubaConsumers,
      symbolicator,
      ...featureServices,
      taskbroker,
      db.service,
      cache.service,
      mc.service,
      ch.service,
      kf.service,
      s3.service,
    ],
    volumes: [
      ...db.volumes,
      ...cache.volumes,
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
          { name: "s3_lifecycle.py", content: file("s3_lifecycle.py") },
          { name: "sentry_nodestore_s3/__init__.py", content: file("sentry_nodestore_s3/__init__.py") },
          { name: "sentry_nodestore_s3/backend.py", content: file("sentry_nodestore_s3/backend.py") },
        ],
        sentryServices.map((s) => ({ service: s.key, path: "/etc/sentry" })),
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
      config("nginx-config", [{ name: "nginx.conf.template", content: file("nginx.conf.template") }], [{ service: "sentry", path: "/etc/nginx/templates" }]),
    ],
    groups: [
      group("Sentry", appKeys),
      group("Sentry consumers", sentryConsumers.map((c) => c.key)),
      group("Snuba", ["snuba-api", ...snubaConsumers.map((c) => c.key)]),
      group("Data", ["postgres", "redis", "memcached", "clickhouse", "kafka", "s3"]),
    ],
  });
}

export default variants({
  default: "errors",
  variants: {
    errors: {
      name: "Errors only",
      description: "Issues, stack traces, releases and alerts, in about 25 services. Needs 16 GB of memory.",
      spec: sentry(false),
    },
    full: {
      name: "Full",
      description: "Adds performance, session replay, profiling, crons, uptime and feedback, in about 50 services. Needs 32 GB.",
      spec: sentry(true),
    },
  },
});
