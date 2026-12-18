import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["dify", "llm", "ai", "agents", "rag", "workflows", "chatbot", "postgres", "redis", "qdrant"],
  website: "https://dify.ai",
  repository: "https://github.com/langgenius/dify",
  docs: "https://docs.dify.ai",
  author: "getployz",
  primaryKeyword: "dify self hosted",
  secondaryKeywords: [
    "self host dify",
    "dify docker",
    "dify docker compose",
    "dify hosting",
    "deploy dify",
  ],
  title: "Self-host Dify: build LLM apps, agents and RAG on your server",
  summary: "Run Dify on your own server: build chatbots, agents and AI workflows on a visual canvas, with knowledge bases in Qdrant and files in S3 storage.",
  about: "Dify is a source-available platform for building apps on large language models. You design a chatbot, an agent or a workflow on a visual canvas, connect it to models from OpenAI, Anthropic, Ollama or any other provider through plugins, give it knowledge bases of your own documents, and publish it as a web app or an API.\n\nSelf-hosting it replaces Dify Cloud's per-workspace plans and message credits: you bring your own model keys and pay only for the server. This template runs Dify's own services the way its Docker Compose file does: the API, a Celery worker and scheduler, the web console, the code sandbox, the plugin daemon and the SSRF proxy. It adds PostgreSQL, Redis, Qdrant for knowledge-base vectors and RustFS for uploaded files, behind one https address.",
  replaces: [
    {
      name: "Dify Cloud Professional",
      url: "https://dify.ai/pricing",
      price: "$59 a month per workspace",
    },
    {
      name: "Dify Cloud Team",
      url: "https://dify.ai/pricing",
      price: "$159 a month per workspace",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 8,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. Dify's twelve services use about 3 GB of memory together before any model runs, so 4 GB is too tight.",
  },
  firstSteps: [
    "Open your Dify address, shown on the dify service in the dashboard. It opens on **Setting up an admin account**: enter your email, a name and a password. The first person to fill it in becomes the owner, so do it right after the deploy.",
    "Open **Integrations** → **Model Provider**, install a provider such as OpenAI, Anthropic or Ollama, then **Add Model** with your API key, or with your Ollama address and model name.",
    "In **Studio**, choose **Create from Blank** → **Chatflow**, pick your model in the LLM node, and ask it something in **Preview**. **Publish** gives you a web app link and an API.",
    "To answer from your own documents, open **Knowledge**, create a knowledge base, upload a file and pick **High Quality** with an embedding model. Then add a **Knowledge Retrieval** node in front of the LLM and set it as the LLM's context.",
  ],
  faqs: [
    {
      q: "Is self-hosted Dify free?",
      a: "Yes. Dify's community edition is source-available under the Dify Open Source License, which is Apache 2.0 with extra conditions, and has no message credits or app limits when you host it, so you pay only for the server and your model provider. The license doesn't let you run it as a multi-tenant service for others or remove Dify's logo from the console; read it before you build a product on it.",
    },
    {
      q: "How is this different from Dify's Docker Compose file?",
      a: "It runs the same `langgenius/dify-api`, `dify-web`, `dify-sandbox` and `dify-plugin-daemon` images in the same roles, without the file. A small Caddy service on your https address takes the place of nginx and routes the console, the API and plugin webhooks. Ployz generates the secret key, the plugin daemon and sandbox keys, and the database, Redis and Qdrant passwords, so no install shares Dify's default keys. Uploaded files and plugin packages go to RustFS's S3 storage instead of a local folder, so no Dify service keeps a volume. It leaves out Weaviate, nginx and certbot, and the optional websocket service for live co-editing of workflows.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Dify keeps its own accounts, and its published web apps, its API and its plugin webhooks have to answer people and programs that have no Ployz account. Its own sign-in guards the console.",
    },
    {
      q: "Which models can I use?",
      a: "Any provider in Dify's plugin marketplace: OpenAI, Anthropic, Gemini, Mistral, OpenRouter, Azure OpenAI and many more, each with your own API key. For local models, add the Ollama template to the same environment from **Create** → **Template** on the canvas, install the Ollama provider in Dify, and use `http://` plus the ollama service's private address and `:11434` as its base URL, such as `http://ollama.internal:11434`. Private addresses resolve only within one environment, so an Ollama in another project can't be reached this way.",
    },
    {
      q: "Where is my data kept?",
      a: "Apps, accounts, conversations and settings are in PostgreSQL, knowledge-base vectors in Qdrant, and uploaded files and plugin packages in RustFS. Each keeps its data on its own volume, so it survives redeploys. Dify contacts its own services only to download plugins from its marketplace and to check for new versions.",
    },
    {
      q: "Does Dify send email?",
      a: "Not until you set it up, so invites show a link you copy and send yourself, and **Forgot password** can't send a code. To turn mail on, set `MAIL_TYPE` to `smtp`, `MAIL_DEFAULT_SEND_FROM`, and `SMTP_SERVER`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` and `SMTP_USE_TLS` on the api and worker services, then deploy.",
    },
    {
      q: "What do the code sandbox and SSRF proxy do?",
      a: "The sandbox runs the Python and JavaScript in workflow Code nodes in a locked-down process, away from the API. The SSRF proxy is the only way out to the internet for that code and for HTTP Request nodes, and it refuses private addresses, so a workflow can't reach your database or other services on your servers.",
    },
    {
      q: "How do I handle more traffic?",
      a: "Add replicas to the api, worker or web service in the dashboard. None of them keeps a volume, and they share PostgreSQL, Redis, Qdrant and the S3 storage, so they can run on any of your servers.",
    },
  ],
  license: "LicenseRef-Dify-Open-Source-License",
  licenseNote: "Dify's license is Apache 2.0 with extra conditions, so it isn't OSI open source: running Dify as a multi-tenant service or removing its logo needs a commercial license.",
  verified: "2026-12-16",
  pairsWith: [
    "ollama",
    "qdrant",
    "litellm",
    "docling-serve",
  ],
};

import { readFileSync } from "node:fs";
import { config, group, hex, postgres, qdrant, redis, ref, rustfs, secret, service, template } from "../../src/helpers.ts";

const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const VERSION = "1.21.0";
const API_IMAGE = `langgenius/dify-api:${VERSION}`;

const db = postgres("postgres", { database: "dify" });
const cache = redis("redis");
const vectors = qdrant("qdrant", { sizeGb: 10 });
const s3 = rustfs("s3", { buckets: "dify,dify-plugins", sizeGb: 20 });

const PUBLIC_URL = ref("dify", "DIFY_URL");
const API_URL = "http://${{ api.PLOYZ_PRIVATE_DOMAIN }}:5001";
const SSRF_PROXY = "http://${{ ssrf-proxy.PLOYZ_PRIVATE_DOMAIN }}:3128";

/** What the API, the worker and the scheduler share: the same app in three modes. */
const appEnv = {
  SECRET_KEY: ref("api", "SECRET_KEY"),
  LOG_LEVEL: "INFO",
  DEPLOY_ENV: "PRODUCTION",
  CONSOLE_API_URL: PUBLIC_URL,
  CONSOLE_WEB_URL: PUBLIC_URL,
  SERVICE_API_URL: PUBLIC_URL,
  APP_API_URL: PUBLIC_URL,
  APP_WEB_URL: PUBLIC_URL,
  FILES_URL: PUBLIC_URL,
  INTERNAL_FILES_URL: API_URL,
  TRIGGER_URL: PUBLIC_URL,
  ENDPOINT_URL_TEMPLATE: `${PUBLIC_URL}/e/{hook_id}`,
  ENABLE_COLLABORATION_MODE: "false",
  DB_TYPE: "postgresql",
  DB_HOST: db.env.PGHOST,
  DB_PORT: db.env.PGPORT,
  DB_USERNAME: db.env.PGUSER,
  DB_PASSWORD: db.env.PGPASSWORD,
  DB_DATABASE: db.env.PGDATABASE,
  REDIS_HOST: cache.env.REDISHOST,
  REDIS_PORT: cache.env.REDISPORT,
  REDIS_PASSWORD: cache.env.REDISPASSWORD,
  CELERY_BROKER_URL: `${cache.env.REDIS_URL}/1`,
  STORAGE_TYPE: "s3",
  S3_ENDPOINT: s3.env.S3_ENDPOINT,
  S3_REGION: s3.env.S3_REGION,
  S3_BUCKET_NAME: "dify",
  S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  S3_ADDRESS_STYLE: "path",
  VECTOR_STORE: "qdrant",
  QDRANT_URL: vectors.env.QDRANT_URL,
  QDRANT_API_KEY: vectors.env.QDRANT_API_KEY,
  QDRANT_CLIENT_TIMEOUT: "20",
  QDRANT_GRPC_ENABLED: "false",
  CODE_EXECUTION_ENDPOINT: "http://${{ sandbox.PLOYZ_PRIVATE_DOMAIN }}:8194",
  CODE_EXECUTION_API_KEY: ref("api", "CODE_EXECUTION_API_KEY"),
  PLUGIN_DAEMON_URL: "http://${{ plugin-daemon.PLOYZ_PRIVATE_DOMAIN }}:5002",
  PLUGIN_DAEMON_KEY: ref("api", "PLUGIN_DAEMON_KEY"),
  PLUGIN_REMOTE_INSTALL_HOST: "${{ plugin-daemon.PLOYZ_PRIVATE_DOMAIN }}",
  PLUGIN_REMOTE_INSTALL_PORT: "5003",
  INNER_API_KEY_FOR_PLUGIN: ref("api", "INNER_API_KEY_FOR_PLUGIN"),
  MARKETPLACE_ENABLED: "true",
  SSRF_PROXY_HTTP_URL: SSRF_PROXY,
  SSRF_PROXY_HTTPS_URL: SSRF_PROXY,
};

/**
 * Celery's own ping over the broker, without loading Dify's settings, which take seconds to import: the worker answers
 * for itself, and the scheduler passes once the broker is up and a worker answers.
 */
const celeryPing = (destination: string) =>
  `import os, socket, sys; from celery import Celery; sys.exit(0 if Celery(broker=os.environ["CELERY_BROKER_URL"]).control.ping(destination=${destination}, timeout=1) else 1)`;

const gateway = service("dify", {
  image: "caddy:2",
  template: { id: "dify", version: 3 },
  startCommand: ["caddy", "run", "--config", "/etc/dify/Caddyfile", "--adapter", "caddyfile"],
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    DIFY_API: "${{ api.PLOYZ_PRIVATE_DOMAIN }}:5001",
    DIFY_WEB: "${{ web.PLOYZ_PRIVATE_DOMAIN }}:3000",
    DIFY_PLUGIN_DAEMON: "${{ plugin-daemon.PLOYZ_PRIVATE_DOMAIN }}:5002",
    DIFY_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
  },
});

const api = service("api", {
  image: API_IMAGE,
  healthcheck: { path: "/health", port: 5001, timeoutSeconds: 300 },
  env: {
    ...appEnv,
    MODE: "api",
    MIGRATION_ENABLED: "true",
    SERVER_WORKER_CLASS: "gevent",
    GUNICORN_TIMEOUT: "360",
    RESPECT_XFORWARD_HEADERS_ENABLED: "true",
    SECRET_KEY: { value: secret(48, "a-zA-Z0-9"), exported: true },
    CODE_EXECUTION_API_KEY: { value: hex(24), exported: true },
    PLUGIN_DAEMON_KEY: { value: secret(48, "a-zA-Z0-9"), exported: true },
    INNER_API_KEY_FOR_PLUGIN: { value: secret(48, "a-zA-Z0-9"), exported: true },
  },
});

const worker = service("worker", {
  image: API_IMAGE,
  healthcheck: { command: ["python", "-c", celeryPing("[f\"celery@{socket.gethostname()}\"]")], timeoutSeconds: 300 },
  env: {
    ...appEnv,
    MODE: "worker",
    MIGRATION_ENABLED: "false",
    CELERY_WORKER_AMOUNT: "4",
  },
});

const beat = service("beat", {
  image: API_IMAGE,
  healthcheck: { command: ["python", "-c", celeryPing("None")], timeoutSeconds: 300 },
  env: {
    ...appEnv,
    MODE: "beat",
    MIGRATION_ENABLED: "false",
  },
  after: ["worker"],
});

const web = service("web", {
  image: `langgenius/dify-web:${VERSION}`,
  healthcheck: { path: "/favicon.ico", port: 3000, timeoutSeconds: 120 },
  env: {
    CONSOLE_API_URL: PUBLIC_URL,
    APP_API_URL: PUBLIC_URL,
    CONSOLE_WEB_URL: PUBLIC_URL,
    APP_WEB_URL: PUBLIC_URL,
    SERVER_CONSOLE_API_URL: API_URL,
    MARKETPLACE_API_URL: "https://marketplace.dify.ai",
    MARKETPLACE_URL: "https://marketplace.dify.ai",
    NEXT_TELEMETRY_DISABLED: "1",
    TEXT_GENERATION_TIMEOUT_MS: "60000",
  },
});

const sandbox = service("sandbox", {
  image: "langgenius/dify-sandbox:0.2.15",
  healthcheck: { path: "/health", port: 8194, timeoutSeconds: 120 },
  env: {
    SANDBOX_PORT: "8194",
    API_KEY: ref("api", "CODE_EXECUTION_API_KEY"),
    GIN_MODE: "release",
    WORKER_TIMEOUT: "15",
    ENABLE_NETWORK: "true",
    HTTP_PROXY: SSRF_PROXY,
    HTTPS_PROXY: SSRF_PROXY,
  },
});

const pluginDaemon = service("plugin-daemon", {
  image: "langgenius/dify-plugin-daemon:0.6.18-local",
  healthcheck: { path: "/health/check", port: 5002, timeoutSeconds: 300 },
  env: {
    SERVER_PORT: "5002",
    SERVER_KEY: ref("api", "PLUGIN_DAEMON_KEY"),
    DIFY_INNER_API_URL: API_URL,
    DIFY_INNER_API_KEY: ref("api", "INNER_API_KEY_FOR_PLUGIN"),
    DB_TYPE: "postgresql",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_USERNAME: db.env.PGUSER,
    DB_PASSWORD: db.env.PGPASSWORD,
    DB_DATABASE: "dify_plugin",
    DB_SSL_MODE: "disable",
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    PLUGIN_STORAGE_TYPE: "aws_s3",
    PLUGIN_STORAGE_OSS_BUCKET: "dify-plugins",
    S3_USE_AWS: "false",
    S3_USE_AWS_MANAGED_IAM: "false",
    S3_USE_PATH_STYLE: "true",
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    AWS_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    PLUGIN_WORKING_PATH: "/app/storage/cwd",
    PLUGIN_REMOTE_INSTALLING_HOST: "0.0.0.0",
    PLUGIN_REMOTE_INSTALLING_PORT: "5003",
    FORCE_VERIFYING_SIGNATURE: "true",
    PLUGIN_PYTHON_ENV_INIT_TIMEOUT: "300",
    PLUGIN_MAX_EXECUTION_TIMEOUT: "600",
    MAX_PLUGIN_PACKAGE_SIZE: "52428800",
  },
  after: ["s3"],
});

const ssrfProxy = service("ssrf-proxy", {
  image: "ubuntu/squid:7.2-26.04",
  replaceEntrypoint: true,
  startCommand: ["/usr/sbin/squid-gnutls", "-f", "/etc/dify-squid/squid.conf", "-NYC"],
  healthcheck: { path: "/squid-internal-mgr/info", port: 3128, timeoutSeconds: 60 },
});

export default template({
  id: "dify",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Dify",
  description: "Build LLM apps, agents and RAG workflows on a visual canvas, with Qdrant for knowledge bases and S3 storage for files.",
  category: "ai",
  icon: "dify",
  services: [
    gateway,
    api,
    worker,
    beat,
    web,
    sandbox,
    pluginDaemon,
    ssrfProxy,
    db.service,
    cache.service,
    vectors.service,
    s3.service,
  ],
  volumes: [...db.volumes, ...cache.volumes, ...vectors.volumes, ...s3.volumes],
  configs: [
    config("caddy-config", [{ name: "Caddyfile", content: file("Caddyfile") }], [{ service: "dify", path: "/etc/dify" }]),
    config("squid-config", [{ name: "squid.conf", content: file("squid.conf") }], [{ service: "ssrf-proxy", path: "/etc/dify-squid" }]),
  ],
  groups: [
    group("Dify", ["dify", "api", "worker", "beat", "web", "sandbox", "plugin-daemon", "ssrf-proxy", "postgres", "redis", "qdrant", "s3"]),
  ],
});
