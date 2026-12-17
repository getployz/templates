import { group, postgres, ref, seaweedfs, secret, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "kestra/kestra:v2.1";

/**
 * Kestra on PostgreSQL (flows, executions, logs and the JDBC queue) with its internal storage, which holds task inputs,
 * outputs and namespace files, on S3 in SeaweedFS. The kestra service runs every server role except the worker, and its
 * embedded Worker Controller hands jobs to the worker service over gRPC on 50051, with a generated password both sides
 * present. A standalone server binds its controller to loopback unless told otherwise. Neither keeps anything on disk.
 */
const db = postgres("postgres", { database: "kestra" });
const s3 = seaweedfs("s3", { buckets: "kestra" });

const configuration = `datasources:
  postgres:
    url: jdbc:postgresql://${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}
    driver-class-name: org.postgresql.Driver
    username: ${db.env.PGUSER}
    password: \${KESTRA_DB_PASSWORD}
kestra:
  url: \${KESTRA_URL}
  encryption:
    secret-key: \${KESTRA_ENCRYPTION_KEY}
  repository:
    type: postgres
  queue:
    type: postgres
  storage:
    type: minio
    minio:
      endpoint: ${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}
      port: 8333
      secure: false
      access-key: \${KESTRA_S3_ACCESS_KEY}
      secret-key: \${KESTRA_S3_SECRET_KEY}
      region: ${s3.env.S3_REGION}
      bucket: kestra
  controller:
    bind-address: 0.0.0.0
  grpc:
    basic-auth:
      enabled: true
      username: kestra
      password: \${KESTRA_GRPC_PASSWORD}
  worker:
    controllers:
      static:
        endpoints:
          - host: ${ref("kestra", "PLOYZ_PRIVATE_DOMAIN")}
            port: 50051
  anonymous-usage-report:
    enabled: false
`;

const shared: Record<string, EnvInput> = {
  KESTRA_CONFIGURATION: configuration,
  KESTRA_DB_PASSWORD: db.env.PGPASSWORD,
  KESTRA_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  KESTRA_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
};

const health = { path: "/health", port: 8081, timeoutSeconds: 300 };

const kestra = service("kestra", {
  image,
  template: { id: "kestra", version },
  startCommand: ["server", "standalone", "--worker-thread=0"],
  replaceEntrypoint: false,
  stopGracePeriod: 360,
  healthcheck: health,
  public: { port: 8080 },
  env: {
    ...shared,
    KESTRA_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/", exported: true },
    KESTRA_ENCRYPTION_KEY: { value: secret(32), exported: true },
    KESTRA_GRPC_PASSWORD: { value: secret(32), exported: true },
  },
});

const worker = service("worker", {
  image,
  startCommand: ["server", "worker"],
  replaceEntrypoint: false,
  after: ["kestra"],
  stopGracePeriod: 360,
  healthcheck: health,
  env: {
    ...shared,
    KESTRA_URL: ref("kestra", "KESTRA_URL"),
    KESTRA_ENCRYPTION_KEY: ref("kestra", "KESTRA_ENCRYPTION_KEY"),
    KESTRA_GRPC_PASSWORD: ref("kestra", "KESTRA_GRPC_PASSWORD"),
  },
});

export default template({
  id: "kestra",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.1",
  name: "Kestra",
  description: "Declarative workflow orchestration in YAML, with a code editor, schedules, webhooks and a scalable worker, on PostgreSQL and S3.",
  category: "automation",
  icon: "kestra",
  services: [kestra, worker, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("Kestra", ["kestra", "worker", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["kestra", "workflow orchestration", "orchestration", "data pipelines", "etl", "yaml", "scheduler", "automation", "postgres"],
  website: "https://kestra.io",
  repository: "https://github.com/kestra-io/kestra",
  docs: "https://kestra.io/docs",
  author: "getployz",
  primaryKeyword: "kestra self hosted",
  secondaryKeywords: [
    "self host kestra",
    "kestra docker",
    "kestra docker compose",
    "deploy kestra",
    "kestra postgres",
    "airflow alternative",
  ],
  title: "Self-host Kestra on your own server",
  summary: "Run Kestra workflow orchestration with PostgreSQL, S3 storage and a separate worker on a server you rent. No limit on flows or executions.",
  about:
    "Kestra is a workflow orchestrator. You describe each workflow, a flow, in YAML: its tasks, their order, the schedule or event that starts it and what happens when a step fails. Kestra runs it, retries what fails and shows every execution with its logs, outputs and a live graph in the browser, where you also write and edit flows with autocompletion. Its plugins cover databases, cloud services, HTTP, Git, dbt, Python, shell and many more.\n\nSelf-hosting suits data and platform teams that want scheduled pipelines, event-driven automations and scripts in one place without a per-task bill. This template runs Kestra's open-source edition the way its distributed setup does: one service runs the UI, API, executor and scheduler, and a separate worker runs tasks. Flows, executions and the queue live in PostgreSQL, and task files go to S3 storage in the project, so neither Kestra service keeps anything on disk and the worker can scale out.",
  replaces: [
    {
      name: "Prefect Cloud Starter",
      url: "https://www.prefect.io/pricing",
      price: "$100 a month for 3 users and 20 deployments",
    },
    {
      name: "Astro (Astronomer) Developer",
      url: "https://www.astronomer.io/pricing/",
      price: "From $0.35 an hour per Deployment, about $250 a month running all the time",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Kestra's two Java services use about 2.5 GB of memory together at rest.",
  },
  firstSteps: [
    "Open your Kestra address, shown on the kestra service in the dashboard, once the deploy finishes. The first start sets up the database, which takes a minute or two.",
    "Kestra opens on its **Create an admin user** page. Enter your email and a password with at least 8 characters, an upper-case letter, a lower-case letter and a digit. The first person to open the page creates the admin, so do it right away. You can skip the **Tell us more** step.",
    "Choose **Create flow from scratch**, replace the example with a flow of your own, such as a Log task followed by a Python script task with `taskRunner: { type: io.kestra.plugin.core.runner.Process }`, and choose **Publish**.",
    "Choose **Execute**. The worker runs each task, and the execution's **Logs** and **Input/Output** tabs show what it printed and the files it made. Add a `Schedule` or `Webhook` trigger to the flow to run it on its own.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kestra free?",
      a: "Yes. Kestra's open-source edition is under the Apache License 2.0, with no limit on flows, executions or plugins. You pay only for the server it runs on. Single sign-on, roles, a secrets manager and Apps are in Kestra's paid Enterprise and Cloud editions.",
    },
    {
      q: "Why does my Python or Shell task fail with a Docker error?",
      a: "Kestra runs script tasks in Docker containers unless a task says otherwise, and this template gives the worker no Docker, which would hand every flow control of the Server. Add `taskRunner: { type: io.kestra.plugin.core.runner.Process }` to each script task, and it runs inside the worker's container, which has Python 3.12 with `pip` and `uv`. Install the packages a script needs with `beforeCommands`, such as `- pip install pandas`. Kestra's open-source edition has no installation-wide default for this, so set it on every script task.",
    },
    {
      q: "Who can sign in to Kestra?",
      a: "Kestra's open-source edition has one account, the admin you create on the setup page. Change its password under the **Kestra** menu at the bottom of the sidebar, with **Change Password**. Everyone you share it with signs in with that account. Kestra's own logins for several people, with roles, come with its Enterprise edition.",
    },
    {
      q: "How do I start a flow from a webhook?",
      a: "Add a `io.kestra.plugin.core.trigger.Webhook` trigger with a `key` of your own to the flow and publish it. Kestra then runs the flow for each request to `https://<your kestra address>/api/v1/main/executions/webhook/<namespace>/<flow id>/<key>`. The key is the secret in that address, so make it long and random. Webhook calls need no Kestra login.",
    },
    {
      q: "How do I run more tasks at once?",
      a: "Raise the replica count of the kestra-worker service in the dashboard and deploy. Each worker connects to the kestra service and takes tasks as it has room, and none keeps files of its own: task files go to the S3 storage in the project.",
    },
    {
      q: "Where does Kestra keep my flows and files?",
      a: "Flows, executions, logs and the key-value store are in the kestra-postgres database. Files that tasks read and write, uploaded inputs and namespace files are in the `kestra` bucket of the kestra-s3 service. Both are on volumes, so they survive a redeploy.",
    },
    {
      q: "How much disk does Kestra need?",
      a: "Kestra's image includes its whole plugin library, so it's about 5 GB to download and 11 GB on disk. Pick a Server with at least 40 GB of disk. After the first deploy the image is cached, so redeploys start quickly.",
    },
    {
      q: "Does Kestra send email?",
      a: "No, not on its own, and it has no password-reset email. Flows send mail only through a mail task you set up with your own SMTP server.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["prefect", "airflow", "metabase", "dagster"],
};
