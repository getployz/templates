import { group, input, inputRef, postgres, redis, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "prefecthq/prefect:3.9-python3.13";

/**
 * Prefect's server (API, UI and background services) on PostgreSQL, with Redis carrying its events and coordinating
 * the background services, so more server replicas can run side by side without scheduling a run twice. A process
 * worker polls the `default` work pool over the private network. The API and UI ask for the auth string
 * `admin:<password>`, which the worker and your own Prefect client send too.
 */
const db = postgres("postgres", { database: "prefect" });
const cache = redis("redis");

const server = service("prefect", {
  image,
  template: { id: "prefect", version },
  startCommand: ["prefect", "server", "start", "--host", "0.0.0.0", "--port", "4200"],
  replaceEntrypoint: false,
  healthcheck: { path: "/api/health", port: 4200, timeoutSeconds: 180 },
  public: { port: 4200 },
  env: {
    PREFECT_SERVER_DATABASE_CONNECTION_URL: `postgresql+asyncpg://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    PREFECT_SERVER_EVENTS_MESSAGING_BROKER: "prefect_redis.messaging",
    PREFECT_SERVER_EVENTS_MESSAGING_CACHE: "prefect_redis.messaging",
    PREFECT_SERVER_EVENTS_CAUSAL_ORDERING: "prefect_redis.ordering",
    PREFECT_SERVER_CONCURRENCY_LEASE_STORAGE: "prefect_redis.lease_storage",
    PREFECT_REDIS_MESSAGING_URL: `${cache.env.REDIS_URL}/0`,
    PREFECT_SERVER_DOCKET_URL: `${cache.env.REDIS_URL}/1`,
    PREFECT_UI_API_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/api",
    PREFECT_SERVER_ANALYTICS_ENABLED: "false",
    PREFECT_PASSWORD: inputRef("PASSWORD"),
    PREFECT_SERVER_API_AUTH_STRING: { value: "admin:${{ PREFECT_PASSWORD }}", exported: true },
  },
});

const worker = service("worker", {
  image,
  startCommand: ["prefect", "worker", "start", "--pool", "default", "--type", "process", "--with-healthcheck"],
  replaceEntrypoint: false,
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 180 },
  env: {
    PREFECT_API_URL: `http://${ref("prefect", "PLOYZ_PRIVATE_DOMAIN")}:4200/api`,
    PREFECT_API_AUTH_STRING: ref("prefect", "PREFECT_SERVER_API_AUTH_STRING"),
    PREFECT_WORKER_WEBSERVER_HOST: "0.0.0.0",
    PREFECT_WORKER_WEBSERVER_PORT: "8080",
  },
});

export default template({
  id: "prefect",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.9",
  name: "Prefect",
  description: "Orchestrate Python workflows with schedules, retries and a run dashboard: the Prefect server, a process worker, PostgreSQL and Redis.",
  category: "automation",
  icon: "prefect",
  inputs: [
    input.secret("PASSWORD", {
      label: "Password",
      hint: "At least 12 characters, with no colon. Prefect asks for admin: followed by this password, and so does your Prefect client.",
      minLength: 12,
      pattern: "[^:]+",
    }),
  ],
  services: [server, worker, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Prefect", ["prefect", "worker", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["prefect", "workflow orchestration", "orchestration", "python", "data pipelines", "etl", "scheduler", "postgres", "redis"],
  website: "https://www.prefect.io",
  repository: "https://github.com/PrefectHQ/prefect",
  docs: "https://docs.prefect.io",
  author: "getployz",
  primaryKeyword: "prefect self hosted",
  secondaryKeywords: [
    "self host prefect",
    "prefect server docker",
    "prefect docker compose",
    "deploy prefect server",
    "prefect worker",
    "prefect cloud alternative",
  ],
  title: "Self-host the Prefect server on your own server",
  summary: "Run the Prefect server, a process worker, PostgreSQL and Redis on a server you rent. Schedule and watch Python flows with no seat or deployment limits.",
  about:
    "Prefect is a workflow orchestrator for Python. You add `@flow` and `@task` to ordinary functions, and Prefect runs them on a schedule or on demand, retries what fails, caches results and records every run, its logs and its task graph in a web UI. A deployment tells Prefect where a flow's code lives, usually a Git repository, and a worker picks up each run and executes it.\n\nSelf-hosting suits data and platform teams that want Prefect's scheduling and observability without Prefect Cloud's per-seat and per-deployment limits. This template runs the open-source Prefect server with its UI, a process worker on the `default` work pool, PostgreSQL for state and Redis for events, so the server and worker keep nothing on disk and either can scale out. The UI and API sit behind a password you choose at install.",
  replaces: [
    {
      name: "Prefect Cloud Starter",
      url: "https://www.prefect.io/pricing",
      price: "$100 a month for 3 users and 20 deployments",
    },
    {
      name: "Prefect Cloud Team",
      url: "https://www.prefect.io/pricing",
      price: "$100 a user a month, for 4 to 8 users",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Prefect address, shown on the prefect service in the dashboard, once the deploy finishes.",
    "Prefect asks for its auth string. Type `admin:` followed by the password you chose when you added the template, such as `admin:my-long-password`, and choose **Login**.",
    "On your computer, install Prefect with `pip install prefect`, point it at your server with `prefect config set PREFECT_API_URL=https://<your prefect address>/api` and `prefect config set PREFECT_API_AUTH_STRING='admin:<your password>'`, then deploy a flow from a Git repository to the `default` work pool, as the FAQ below shows.",
    "In Prefect, open **Deployments**, pick your deployment and choose **Run** → **Quick run**. The prefect-worker service clones the repository and runs the flow, and the run's page shows its logs and every task.",
  ],
  faqs: [
    {
      q: "Is self-hosted Prefect free?",
      a: "Yes. The Prefect server is open source under the Apache License 2.0, with no limit on users, flows, deployments or runs. You pay only for the server it runs on. Single sign-on, roles and several workspaces are in Prefect Cloud's paid plans.",
    },
    {
      q: "How do I deploy my first flow?",
      a: "Put your flow in a Git repository, then run a short script on your computer with your Prefect client pointed at your server: `from prefect import flow`, then `flow.from_source(source=\"https://github.com/PrefectHQ/quickstart.git\", entrypoint=\"01_getting_started.py:main\").deploy(name=\"my-first-deployment\", work_pool_name=\"default\")`. Swap in your own repository and `file.py:function`. The worker clones the repository at the start of every run, so a push to it changes what the next run executes. For a private repository, pass a `GitRepository` with a credentials block instead of the URL.",
    },
    {
      q: "Who can sign in to Prefect?",
      a: "Anyone with the auth string, `admin:` followed by the install's password. The open-source Prefect server has one shared login rather than accounts. To change the password, open the prefect service's **Variables** in the dashboard, delete `PREFECT_PASSWORD`, add it again with the new password and **Sealed** ticked, and deploy. The worker gets the new string in the same deploy. Then update `PREFECT_API_AUTH_STRING` on your own computer.",
    },
    {
      q: "How do I install the Python packages my flows need?",
      a: "The worker runs flows in its own container, which has Python 3.13 and Prefect. Set `EXTRA_PIP_PACKAGES` on the prefect-worker service to a space-separated list, such as `pandas requests`, and deploy: the image installs them each time the worker starts.",
    },
    {
      q: "How do I run more flows at once?",
      a: "Raise the replica count of the prefect-worker service in the dashboard and deploy. Every worker polls the same `default` work pool, and none keeps anything on disk. The prefect service can run more replicas too, since its events and background services coordinate through Redis.",
    },
    {
      q: "Does Prefect send email?",
      a: "No. The open-source server has no email. Get alerts with an automation under **Automations** that posts to Slack, Microsoft Teams or a webhook when a run fails.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["kestra", "airflow", "metabase"],
};
