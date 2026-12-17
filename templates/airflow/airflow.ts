import { config, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template, volume, group, secret, type EnvInput, type TemplateSpec } from "../../src/helpers.ts";

export const version = 1;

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
 * Airflow 3 on the CeleryExecutor: the API server (UI and REST API), scheduler, DAG processor, triggerer and `workers`
 * Celery worker replicas, on PostgreSQL with Redis as the Celery broker. Task logs go to S3 on SeaweedFS, so the UI
 * reads them after a worker is replaced. DAG files live on one volume that FileBrowser writes behind the Ployz login and
 * the DAG processor and workers read.
 */
export function airflow(opts: { workers: number }): TemplateSpec {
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
      'airflow db migrate && airflow users create --role Admin --username "$ADMIN_USERNAME" --email "$ADMIN_EMAIL" --password "$ADMIN_PASSWORD" --firstname Airflow --lastname Admin',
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
    replicas: opts.workers,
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

  return template({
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
}
