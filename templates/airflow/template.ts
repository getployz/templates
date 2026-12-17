import { config, group, hex, input, inputRef, postgres, redis, ref, seaweedfs, secret, service, template, volume, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "apache/airflow:3.4.1";
const dags = "/opt/airflow/dags";
/**
 * The DAGs volume mounts on FileBrowser at its image's data folder, which FileBrowser's UID 1000 owns, so a new volume
 * starts owned by that UID and FileBrowser can write it; the Airflow services mount it after FileBrowser and only read.
 * Docker copies the image's default config.yaml in with it, which the first start removes.
 */
const filesRoot = "/home/filebrowser/data";

const filesConfig = `http:
  port: 80
server:
  disableUpdateCheck: true
  sources:
    - path: ${filesRoot}
      name: DAGs
      config:
        defaultEnabled: true
auth:
  methods:
    noauth: true
    password:
      enabled: false
`;

/**
 * Airflow 3 on the CeleryExecutor: the API server (UI and REST API), scheduler, DAG processor, triggerer and a Celery
 * worker, on PostgreSQL with Redis as the Celery broker. Task logs go to S3 on SeaweedFS, so the UI
 * reads them after a worker is replaced. DAG files live on one volume that FileBrowser writes behind the Ployz login and
 * the DAG processor and workers read.
 */
const db = postgres("postgres", { database: "airflow" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { buckets: "airflow-logs" });

const sqlConn = `postgresql+psycopg2://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`;
const s3Conn = `{"conn_type": "aws", "login": "${s3.env.S3_ACCESS_KEY_ID}", "password": "${s3.env.S3_SECRET_ACCESS_KEY}", "extra": {"endpoint_url": "${s3.env.S3_ENDPOINT}", "region_name": "${s3.env.S3_REGION}"}}`;

const shared: Record<string, EnvInput> = {
  AIRFLOW__CORE__EXECUTOR: "CeleryExecutor",
  AIRFLOW__CORE__AUTH_MANAGER: "airflow.providers.fab.auth_manager.fab_auth_manager.FabAuthManager",
  AIRFLOW__CORE__LOAD_EXAMPLES: "true",
  AIRFLOW__DAG_PROCESSOR__REFRESH_INTERVAL: "60",
  AIRFLOW__CORE__HOSTNAME_CALLABLE: "airflow.utils.net.get_host_ip_address",
  AIRFLOW__DATABASE__SQL_ALCHEMY_CONN: sqlConn,
  AIRFLOW__CELERY__RESULT_BACKEND: `db+${sqlConn}`,
  AIRFLOW__CELERY__BROKER_URL: `${cache.env.REDIS_URL}/0`,
  AIRFLOW__LOGGING__REMOTE_LOGGING: "true",
  AIRFLOW__LOGGING__DELETE_LOCAL_LOGS: "true",
  AIRFLOW__LOGGING__REMOTE_BASE_LOG_FOLDER: "s3://airflow-logs/logs",
  AIRFLOW__LOGGING__REMOTE_LOG_CONN_ID: "airflow_logs",
  AIRFLOW_CONN_AIRFLOW_LOGS: s3Conn,
};
const keys = ["AIRFLOW__CORE__FERNET_KEY", "AIRFLOW__API_AUTH__JWT_SECRET", "AIRFLOW__API__SECRET_KEY", "AIRFLOW__API__BASE_URL", "AIRFLOW__CORE__EXECUTION_API_SERVER_URL"];
const fromApi = Object.fromEntries(keys.map((key) => [key, ref("airflow", key)]));

const api = service("airflow", {
  image,
  template: { id: "airflow", version },
  startCommand: ["api-server"],
  replaceEntrypoint: false,
  preDeployCommand: [
    "bash",
    "-c",
    'airflow db migrate && airflow users create --role Admin --username="$ADMIN_USERNAME" --email="$ADMIN_EMAIL" --password="$ADMIN_PASSWORD" --firstname Airflow --lastname Admin',
  ],
  preDeployTimeout: 900,
  healthcheck: { path: "/api/v2/monitor/health", port: 8080, timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    ...shared,
    AIRFLOW_FERNET: secret(43, "A-Za-z0-9_-"),
    AIRFLOW__CORE__FERNET_KEY: { value: "${{ AIRFLOW_FERNET }}=", exported: true },
    AIRFLOW__API_AUTH__JWT_SECRET: { value: hex(32), exported: true },
    AIRFLOW__API__SECRET_KEY: { value: hex(32), exported: true },
    AIRFLOW__API__BASE_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    AIRFLOW__CORE__EXECUTION_API_SERVER_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080/execution/", exported: true },
    AIRFLOW__FAB__ENABLE_PROXY_FIX: "True",
    ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const scheduler = service("scheduler", {
  image,
  startCommand: ["scheduler"],
  replaceEntrypoint: false,
  healthcheck: { path: "/health", port: 8974, timeoutSeconds: 180 },
  env: { ...shared, ...fromApi, AIRFLOW__SCHEDULER__ENABLE_HEALTH_CHECK: "true" },
});

const jobCheck = (jobType: string) => ["airflow", "jobs", "check", "--job-type", jobType, "--local"];

const dagProcessor = service("dag-processor", {
  image,
  startCommand: ["dag-processor"],
  replaceEntrypoint: false,
  after: ["files"],
  healthcheck: { command: jobCheck("DagProcessorJob"), timeoutSeconds: 180 },
  env: { ...shared, ...fromApi },
});

const triggerer = service("triggerer", {
  image,
  startCommand: ["triggerer"],
  replaceEntrypoint: false,
  healthcheck: { command: jobCheck("TriggererJob"), timeoutSeconds: 180 },
  env: { ...shared, ...fromApi },
});

const worker = service("worker", {
  image,
  startCommand: ["celery", "worker"],
  replaceEntrypoint: false,
    after: ["files"],
  healthcheck: {
    command: ["sh", "-c", 'celery --app airflow.providers.celery.executors.celery_executor.app inspect ping -d "celery@$HOSTNAME"'],
    timeoutSeconds: 180,
  },
  env: { ...shared, ...fromApi, DUMB_INIT_SETSID: "0" },
});

const files = service("files", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  startCommand: ["sh", "-c", `{ [ -e ${filesRoot}/.ployz-dags ] || { rm -f ${filesRoot}/config.yaml && touch ${filesRoot}/.ployz-dags; }; } && exec ./filebrowser`],
  replaceEntrypoint: true,
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: true, appAuthOff: "`auth.methods.noauth: true` in its config.yaml turns FileBrowser's own login off." },
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
    FILEBROWSER_DATABASE_PATH: "/home/filebrowser/database.sqlite",
  },
});

export default template({
  id: "airflow",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3.4",
  name: "Apache Airflow",
  description: "Schedule and monitor data pipelines written in Python, with Celery workers, PostgreSQL, Redis and a DAG file manager.",
  category: "automation",
  icon: "airflow",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "The username you sign in to Airflow with. Letters, digits, dots, dashes and underscores.",
      required: true,
      pattern: "[A-Za-z0-9._-]+",
      maxLength: 64,
    }),
    input.string("ADMIN_EMAIL", { label: "Admin email", required: true, format: "email" }),
    input.secret("ADMIN_PASSWORD", { label: "Admin password", hint: "At least 12 characters. You sign in to Airflow with it.", minLength: 12 }),
  ],
  services: [api, scheduler, dagProcessor, triggerer, worker, files, db.service, cache.service, s3.service],
  volumes: [
    volume("dags", [{ service: "files", path: filesRoot }, { service: "dag-processor", path: dags }, { service: "worker", path: dags }], { sizeGb: 1, sharedWrites: true }),
    ...db.volumes,
    ...cache.volumes,
    ...s3.volumes,
  ],
  configs: [config("files-config", [{ name: "config.yaml", content: filesConfig }], [{ service: "files", path: "/etc/filebrowser" }])],
  groups: [group("Airflow", ["airflow", "scheduler", "dag-processor", "triggerer", "worker", "files", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["airflow", "apache airflow", "data pipelines", "etl", "orchestration", "scheduler", "python", "celery", "postgres"],
  website: "https://airflow.apache.org",
  repository: "https://github.com/apache/airflow",
  docs: "https://airflow.apache.org/docs/apache-airflow/stable/",
  author: "getployz",
  primaryKeyword: "airflow self hosted",
  secondaryKeywords: [
    "self host airflow",
    "apache airflow docker",
    "airflow docker compose",
    "airflow 3 docker",
    "deploy airflow",
    "airflow celery executor",
  ],
  title: "Self-host Apache Airflow 3 on your own server",
  summary: "Run Apache Airflow 3 with Celery workers, PostgreSQL and Redis on a server you rent, and upload DAGs from your browser. No per-task or per-hour fees.",
  about:
    "Apache Airflow is the most widely used open-source tool for scheduling data pipelines. You write each pipeline as a DAG, a Python file that lists tasks and the order they run in, and Airflow runs it on a schedule or when data arrives, retries what fails and shows every run, its logs and its timing in a web UI.\n\nSelf-hosting suits data and platform teams that want Airflow without a managed service's per-environment bill. This template runs Airflow 3 the way its Docker Compose does, split into services: the API server with the UI, the scheduler, the DAG processor, the triggerer and a Celery worker, on PostgreSQL with Redis as the task queue. Task logs go to S3 storage in the project, so they outlive a worker. DAG files live on a volume you manage from your browser with FileBrowser, behind your Ployz login.",
  replaces: [
    {
      name: "Astro (Astronomer) Developer",
      url: "https://www.astronomer.io/pricing/",
      price: "From $0.35 an hour per Deployment, about $250 a month running all the time",
    },
    {
      name: "Amazon MWAA",
      url: "https://aws.amazon.com/managed-workflows-for-apache-airflow/pricing/",
      price: "From $0.49 an hour for a small environment, about $360 a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. Airflow's services use about 3 GB of memory together.",
  },
  firstSteps: [
    "Open your Airflow address, shown on the airflow service in the dashboard, once the deploy finishes. The first start sets up the database, which takes a minute or two.",
    "Sign in with the admin username and password you chose when you added the template.",
    "Try a DAG Airflow ships with: open **Dags**, find `example_bash_operator`, switch it on with its toggle and choose **Trigger**. Each task turns green as the worker runs it, and you can open a task to read its log.",
    "Open the address on the airflow-files service, choose **Continue with Ployz**, and upload your own DAG `.py` files. Airflow picks them up within a minute or two, paused, under **Dags**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Airflow free?",
      a: "Yes. Apache Airflow is open source under the Apache License 2.0, with no limit on DAGs, tasks or users. You pay only for the server it runs on.",
    },
    {
      q: "How do I add my DAGs?",
      a: "Upload them with the file manager. Open the address on the airflow-files service in the dashboard, choose **Continue with Ployz**, and drop your `.py` files (and any helper modules next to them) into the DAGs folder. The DAG processor scans the folder every minute, so a new file appears under **Dags** in Airflow within a minute or two, paused until you switch it on. To change a DAG, upload the new version over the old one.",
    },
    {
      q: "Can Airflow read my DAGs from a Git repository instead?",
      a: "Yes, with Airflow 3's Git DAG bundle, which this image includes. In Airflow, open **Admin** → **Connections** and add a **Git** connection with your repository URL (and an access token for a private repository). Then, in the dashboard, set `AIRFLOW__DAG_PROCESSOR__DAG_BUNDLE_CONFIG_LIST` on the airflow, airflow-scheduler, airflow-dag-processor, airflow-triggerer and airflow-worker services to a list naming a `GitDagBundle` with that connection, as [Airflow's DAG bundle docs](https://airflow.apache.org/docs/apache-airflow/stable/administration-and-deployment/dag-bundles.html) show, and deploy. The list replaces the default `dags-folder` bundle, so keep that entry in it if you still want files you upload to load. Each worker then fetches the commit a run started from.",
    },
    {
      q: "Who can sign in to Airflow?",
      a: "People with an Airflow account. The template creates the admin account you named when you added it; add more people under **Security** → **Users** with the role they need (Viewer, User, Op or Admin). The airflow-files service, which can change your DAGs, is behind the Ployz login, so only people in your Ployz organization can open it. Services running on your Servers can still reach it on its private address without a login, and a DAG runs code with Airflow's access to its database and connections, so only run code you trust in the same Cluster.",
    },
    {
      q: "How do I install Python packages my DAGs need?",
      a: "Airflow's image already includes the providers for Amazon, Google, Postgres, HTTP, Slack, SSH, Docker and many more. For anything else, build your own image `FROM apache/airflow:3.4.1` with a `pip install` line, push it to a registry, and set it as the image of the airflow, airflow-scheduler, airflow-dag-processor, airflow-triggerer and airflow-worker services, so every part of Airflow runs the same code.",
    },
    {
      q: "How do I run more tasks at once?",
      a: "Raise the replica count of the airflow-worker service in the dashboard and deploy. Each Celery worker runs up to 16 tasks at a time and takes them from the same Redis queue. Workers keep no state of their own: task logs go to the S3 storage in the project.",
    },
    {
      q: "How do I hide the example DAGs?",
      a: "Set `AIRFLOW__CORE__LOAD_EXAMPLES` to `false` on the airflow, airflow-scheduler, airflow-dag-processor, airflow-triggerer and airflow-worker services and deploy. Airflow then removes the examples from the **Dags** list; your own DAGs and their history stay.",
    },
    {
      q: "Does Airflow send email?",
      a: "Not until you set it up. Airflow sends email only from tasks and failure alerts that you configure with an SMTP connection, and it has no password-reset email, so nothing is lost without it. To send alerts, add an SMTP connection under **Admin** → **Connections** and use it in your DAGs.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["metabase", "clickhouse", "grafana", "dagster"],
};
