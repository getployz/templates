import { config, group, hex, input, inputRef, postgres, redis, ref, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/** The `-dev` build is the release with database drivers; the plain build has none, not even PostgreSQL's for its own data. */
const image = "apache/superset:6.1.0-dev";
const configDir = "/etc/superset";

const supersetConfig = `import os

from cachelib.redis import RedisCache
from redis import Redis

SECRET_KEY = os.environ["SUPERSET_SECRET_KEY"]
SQLALCHEMY_DATABASE_URI = os.environ["DATABASE_URL"]
SQLALCHEMY_EXAMPLES_URI = os.environ["EXAMPLES_DATABASE_URL"]
REDIS_URL = os.environ["REDIS_URL"]

CACHE_CONFIG = {
    "CACHE_TYPE": "RedisCache",
    "CACHE_DEFAULT_TIMEOUT": 300,
    "CACHE_KEY_PREFIX": "superset_",
    "CACHE_REDIS_URL": f"{REDIS_URL}/1",
}
DATA_CACHE_CONFIG = {**CACHE_CONFIG, "CACHE_KEY_PREFIX": "superset_data_"}
RESULTS_BACKEND = RedisCache(host=Redis.from_url(f"{REDIS_URL}/1"), key_prefix="superset_results_")
RATELIMIT_STORAGE_URI = f"{REDIS_URL}/2"


class CeleryConfig:
    broker_url = f"{REDIS_URL}/0"
    result_backend = f"{REDIS_URL}/0"
    imports = ("superset.sql_lab", "superset.tasks.cache")
    worker_prefetch_multiplier = 1
    task_acks_late = False


CELERY_CONFIG = CeleryConfig
ENABLE_PROXY_FIX = True
SESSION_COOKIE_SECURE = True
`;

/**
 * Runs before every deploy: migrates Superset's database, creates the admin from the install inputs (a no-op once it
 * exists), syncs roles and permissions, and loads the example dashboards once. Examples load with overwrite, so a marker
 * table in the examples database keeps a redeploy from resetting them.
 */
const setup = `#!/bin/sh
set -e
superset db upgrade
superset fab create-admin --username "$ADMIN_USERNAME" --email "$ADMIN_EMAIL" --password "$ADMIN_PASSWORD" --firstname Superset --lastname Admin
superset init
marker() {
  python - "$1" <<'PY'
import os, sys
import sqlalchemy as sa
engine = sa.create_engine(os.environ["EXAMPLES_DATABASE_URL"])
if sys.argv[1] == "check":
    sys.exit(0 if sa.inspect(engine).has_table("ployz_examples_loaded") else 1)
with engine.begin() as conn:
    conn.execute(sa.text("CREATE TABLE IF NOT EXISTS ployz_examples_loaded ()"))
PY
}
if [ "$SUPERSET_LOAD_EXAMPLES" = "yes" ] && ! marker check; then
  superset load-examples
  marker set
fi
`;

const db = postgres("postgres", { database: "superset", databases: ["examples"] });
const cache = redis("redis");

const shared: Record<string, EnvInput> = {
  SUPERSET_CONFIG_PATH: `${configDir}/superset_config.py`,
  DATABASE_URL: db.env.DATABASE_URL,
  EXAMPLES_DATABASE_URL: `postgresql://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/examples`,
  REDIS_URL: cache.env.REDIS_URL,
};

const app = service("superset", {
  image,
  template: { id: "superset", version },
  preDeployCommand: ["sh", `${configDir}/setup.sh`],
  preDeployTimeout: 1800,
  healthcheck: { path: "/health", port: 8088, timeoutSeconds: 180 },
  public: { port: 8088 },
  env: {
    ...shared,
    SUPERSET_SECRET_KEY: { value: hex(32), exported: true },
    SUPERSET_LOAD_EXAMPLES: "yes",
    ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const worker = service("worker", {
  image,
  startCommand: ["celery", "--app=superset.tasks.celery_app:app", "worker", "-O", "fair", "-l", "INFO", "--concurrency=2"],
  replaceEntrypoint: false,
  after: ["superset"],
  healthcheck: {
    command: [
      "python",
      "-c",
      'import os, socket, sys; from celery import Celery; sys.exit(0 if Celery(broker=os.environ["REDIS_URL"] + "/0").control.ping(destination=["celery@" + socket.gethostname()], timeout=2) else 1)',
    ],
    timeoutSeconds: 120,
  },
  env: { ...shared, SUPERSET_SECRET_KEY: ref("superset", "SUPERSET_SECRET_KEY") },
});

export default template({
  id: "superset",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6.1",
  name: "Apache Superset",
  description: "Explore data and build dashboards with a no-code chart builder and a SQL editor, on PostgreSQL with a Celery worker and Redis.",
  category: "analytics",
  icon: "superset",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "The username you sign in to Superset with. Letters, digits, dots, dashes and underscores.",
      required: true,
      pattern: "[A-Za-z0-9._-]+",
      maxLength: 64,
    }),
    input.string("ADMIN_EMAIL", { label: "Admin email", required: true, format: "email" }),
    input.secret("ADMIN_PASSWORD", { label: "Admin password", hint: "At least 12 characters. You sign in to Superset with it.", minLength: 12 }),
  ],
  services: [app, worker, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  configs: [
    ...db.configs,
    config(
      "config",
      [
        { name: "superset_config.py", content: supersetConfig },
        { name: "setup.sh", content: setup },
      ],
      [{ service: "superset", path: configDir }, { service: "worker", path: configDir }],
    ),
  ],
  groups: [group("Superset", ["superset", "worker", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["superset", "apache superset", "bi", "business intelligence", "dashboards", "data visualization", "sql", "analytics"],
  website: "https://superset.apache.org",
  repository: "https://github.com/apache/superset",
  docs: "https://superset.apache.org/docs/intro",
  author: "getployz",
  primaryKeyword: "apache superset self hosted",
  secondaryKeywords: [
    "self host superset",
    "superset docker",
    "apache superset docker compose",
    "open source bi tool",
    "deploy apache superset",
  ],
  title: "Self-host Apache Superset dashboards on your own server",
  summary: "Run Apache Superset on a server you rent: connect your databases, explore them in SQL Lab and share dashboards, with no per-seat fees.",
  about:
    "Apache Superset is an open-source business intelligence platform. You connect it to a database or warehouse, then build charts with its no-code chart builder or write SQL in SQL Lab, and arrange the charts into interactive dashboards with filters.\n\nIt suits data teams that want a full BI tool on their own infrastructure instead of paying per user. This template runs Superset the way its production guide describes: the web app on PostgreSQL for its own data, Redis for caching and query results, and a Celery worker for long-running SQL. It loads Superset's example dashboards on the first deploy so you have something to explore before you connect your own data, and it includes drivers for PostgreSQL, MySQL, BigQuery, Trino and DuckDB.",
  replaces: [
    {
      name: "Preset Professional",
      url: "https://preset.io/pricing/",
      price: "$20 per user a month, billed yearly",
    },
    {
      name: "Tableau Cloud Creator",
      url: "https://www.tableau.com/pricing/teams-orgs",
      price: "$75 per user a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Superset's services use about 1 GB of memory together once running.",
  },
  firstSteps: [
    "Open your Superset address, shown on the superset service in the dashboard, once the deploy finishes. The first deploy sets up the database and loads the example dashboards, which takes about five minutes.",
    "Sign in with the admin username and password you chose when you added the template.",
    "Open **Dashboards** and pick an example such as **World Bank's Data** to see how charts and filters work together.",
    "Connect your own data under **Settings** → **Database Connections** → **+ Database**, then query it in **SQL** → **SQL Lab** and save a result as a chart on a dashboard.",
  ],
  faqs: [
    {
      q: "Is self-hosted Superset free?",
      a: "Yes. Apache Superset is open source under the Apache License 2.0, with no limit on users, dashboards or databases. You pay only for the server it runs on.",
    },
    {
      q: "Who can sign in to Superset?",
      a: "People with a Superset account. The template creates the admin account you named when you added it, and Superset has no public sign-up, so only you can sign in at first. Add people under **Settings** → **List Users** and give them a role: **Gamma** can build charts and dashboards on the databases you grant it through another role, **Alpha** sees every database and can add new ones, and **Admin** can change everything.",
    },
    {
      q: "Which databases can Superset connect to?",
      a: "This image includes drivers for PostgreSQL, MySQL and MariaDB, BigQuery, Trino and DuckDB, so you can pick them under **+ Database** right away. Superset supports many more, such as ClickHouse, Snowflake and SQL Server, once their Python driver is installed: build your own image `FROM apache/superset:6.1.0-dev` with a `pip install` line for the driver, push it to a registry, and set it as the image of the superset and superset-worker services.",
    },
    {
      q: "How do I run long queries in the background?",
      a: "Edit the database connection, open **Advanced** → **Performance** and turn on **Asynchronous query execution**. SQL Lab then hands that database's queries to the superset-worker service and keeps their results in Redis, so a query can run longer than a web request. Raise the worker's replica count in the dashboard to run more at once.",
    },
    {
      q: "Can I hide the example dashboards?",
      a: "Delete them in Superset under **Dashboards** and **Charts**; a redeploy won't bring them back. To skip them on a new install, set `SUPERSET_LOAD_EXAMPLES` to `no` on the superset service before the first deploy. The examples live in their own `examples` database on the PostgreSQL service, apart from Superset's own data. Superset reaches it as the database's owner, so keep the **examples** connection to admins rather than granting it to other roles.",
    },
    {
      q: "How do I change my password?",
      a: "In Superset, open your name in the top right, choose **Info** → **Reset my password**. Changing the admin password variable in the dashboard later does nothing, because Superset creates the admin only once. An admin can reset anyone's password under **Settings** → **List Users**.",
    },
    {
      q: "Does Superset need email?",
      a: "No. Superset has no password-reset email; admins reset passwords for people in **List Users**. Email is only for alerts and scheduled reports, which this template leaves off.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["redash", "metabase", "clickhouse", "postgres", "mage-ai"],
};
