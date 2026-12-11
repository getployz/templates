import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["langfuse", "llm", "observability", "tracing", "evals", "prompt-management", "ai", "clickhouse", "postgres"],
  website: "https://langfuse.com",
  repository: "https://github.com/langfuse/langfuse",
  docs: "https://langfuse.com/self-hosting",
  author: "getployz",
  primaryKeyword: "langfuse self hosted",
  secondaryKeywords: [
    "self host langfuse",
    "langfuse docker",
    "langfuse docker compose",
    "langfuse hosting",
    "deploy langfuse",
    "langsmith alternative",
  ],
  title: "Self-host Langfuse: open-source LLM tracing and evals",
  summary: "Run Langfuse on PostgreSQL, ClickHouse, Redis and S3 storage on a server you rent: trace LLM calls, score outputs and manage prompts, ready to sign in.",
  about: "Langfuse is an open-source LLM engineering platform. Its SDKs for Python and JavaScript, and its OpenTelemetry endpoint, record every LLM call, tool call and agent step in your app as a trace, with inputs, outputs, latency, token usage and cost. On top of the traces you get dashboards, prompt management with versions, datasets and experiments, user feedback and LLM-as-a-judge evaluations.\n\nIt's the self-hosted alternative to LangSmith and to Langfuse's own cloud: your prompts and completions stay on your server, with no per-seat or per-trace bill. This template runs Langfuse v4 the way its Docker Compose file does, as a web app and a background worker on PostgreSQL, ClickHouse for traces, Redis for the queue and an S3 store for raw events and media. The deploy creates your account and organization from the email and password you choose at install and turns public sign-up off, so you open the address and sign in.",
  replaces: [
    {
      name: "LangSmith Plus",
      url: "https://www.langchain.com/pricing",
      price: "$39 per seat a month",
    },
    {
      name: "Langfuse Cloud Core",
      url: "https://langfuse.com/pricing",
      price: "$29 a month",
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
    "Open your Langfuse address, shown on the langfuse service in the dashboard, once the deploy finishes. The first deploy sets up PostgreSQL and ClickHouse before Langfuse starts, which takes a minute or two.",
    "Sign in with the email and password you chose at install. Your organization is already there.",
    "Choose **New project**, name it, then open the project's **Settings** → **API Keys** → **Create new API key**. Copy the public key, secret key and host.",
    "Set `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` and `LANGFUSE_BASE_URL` (your Langfuse address) in your app, add the Langfuse SDK and run it once. The trace shows up under **Tracing** within seconds.",
  ],
  faqs: [
    {
      q: "Is self-hosted Langfuse free?",
      a: "Yes. Langfuse's core is open source under the MIT license, with no limit on users, projects, traces or retention, so you pay only for the server. A few enterprise features, such as SCIM, audit logs, data retention policies and project-level roles, need a license key from Langfuse; tracing, evals, prompt management, datasets, dashboards and the API work without one.",
    },
    {
      q: "Langfuse or LangSmith: which should I pick?",
      a: "Both trace LLM calls, run evaluations and manage prompts. Langfuse is open source under MIT, free to self-host with no usage limits, and works with any framework through its SDKs and OpenTelemetry. LangSmith comes from the LangChain team and fits best if you build on LangChain or LangGraph; it's closed source, and self-hosting it is an add-on to its Enterprise plan. Pick Langfuse to keep your traces on your own server for the price of the server.",
    },
    {
      q: "How is this different from Langfuse's Docker Compose file?",
      a: "It runs the same containers as Langfuse's own docker-compose.yml: langfuse-web, langfuse-worker, PostgreSQL, ClickHouse, Redis and an S3 store (SeaweedFS in place of MinIO). Ployz puts Langfuse on HTTPS at its own address and sets `NEXTAUTH_URL` from it, generates `NEXTAUTH_SECRET`, `SALT`, `ENCRYPTION_KEY` and every database password instead of Compose's placeholders, creates your account, and turns open sign-up off.",
    },
    {
      q: "Is this Langfuse v3 or v4?",
      a: "Langfuse v4, the current major release. ClickHouse is held at 26.3.62.3, the release Langfuse's own Docker Compose file runs, until Langfuse's migrations support newer ClickHouse patches: from 26.3.78 and 26.8.61 on, ClickHouse refuses a settings change one of them makes. New installs start on v4's data model, so use the current SDKs: Python SDK v3 or newer and JS/TS SDK v4 or newer. Older SDKs that send to the legacy ingestion API are rejected.",
    },
    {
      q: "Who can open my Langfuse?",
      a: "Anyone with the address reaches Langfuse's own sign-in, and your apps send traces to the same address with their API keys. Langfuse keeps its own accounts, so there's no Ployz login in front of it. Sign-up is off (`AUTH_DISABLE_SIGNUP=true`), so the only account is the one made from your install inputs.",
    },
    {
      q: "How do I add teammates?",
      a: "Set up email first (see the password-reset question), then invite them under **Organization settings** → **Members**. Because sign-up is off, they can't create their account yet: on the langfuse service in the dashboard, set `AUTH_EMAIL_VERIFICATION_REQUIRED` to `true` and `AUTH_DISABLE_SIGNUP` to `false`, deploy, and let them sign up with the invited email, which Langfuse confirms with a code it emails them. Then set `AUTH_DISABLE_SIGNUP` back to `true` and deploy again. Don't open sign-up without email verification: anyone who signs up with an invited address gets that invite.",
    },
    {
      q: "How do I send traces from my app?",
      a: "Create an API key in the project's **Settings** → **API Keys**, then set `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` and `LANGFUSE_BASE_URL=https://<your langfuse address>` where your app runs. The Python (`pip install langfuse`) and JS/TS (`@langfuse/tracing`) SDKs read them, and so do Langfuse's integrations for OpenAI, LangChain, LlamaIndex, the Vercel AI SDK and others. Any OpenTelemetry exporter can also send to `/api/public/otel`.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Langfuse's SDKs upload images, audio and files attached to traces straight to S3 with short-lived signed links, and the UI shows them and hands out batch exports the same way, so those links have to work from outside your Servers. Every request still needs the store's generated keys or a signed link, so nobody can list or read files without one. Raw trace events go to the same store over the private network.",
    },
    {
      q: "I forgot my password. How do I get back in?",
      a: "Langfuse sends password-reset emails only when email is set up. Add `SMTP_CONNECTION_URL` (such as `smtp://user:password@smtp.example.com:587`, as a Sealed variable) and `EMAIL_FROM_ADDRESS` on the langfuse and worker services, deploy, then use **Forgot password** on the sign-in page. Changing the password input after install doesn't change an existing account.",
    },
    {
      q: "Where does Langfuse keep my data?",
      a: "Users, projects, prompts, API keys and settings are in PostgreSQL. Traces, observations and scores are in ClickHouse. Raw ingested events, media and exports are in the S3 store. Each has its own volume on your Server, and the langfuse and worker services keep none, so you can add replicas of either from the dashboard.",
    },
  ],
  verified: "2026-12-11",
  license: "MIT",
  pairsWith: [
    "litellm",
    "open-webui",
    "n8n",
  ],
};

import { clickhouse, group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "langfuse" });
const cache = redis("redis");
const events = clickhouse("clickhouse", {
  sizeGb: 20,
  pin: {
    version: "26.3.62.3",
    reason: "Langfuse's ClickHouse migration 0048 alters enable_block_number_column on the scores table, which ClickHouse 26.8.61 and 26.3.78 refuse since ClickHouse#136629, so a fresh install fails; Langfuse's own compose file runs 26.3.62.3.",
    upstream: [
      "https://github.com/ClickHouse/ClickHouse/pull/136629",
      "https://github.com/langfuse/langfuse/blob/main/docker-compose.yml",
    ],
  },
});
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "langfuse", public: true });

const publicUrl = `https://${ref("langfuse", "PLOYZ_PUBLIC_DOMAIN")}`;
const s3PublicUrl = `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`;

const s3Env = (use: string): Record<string, EnvInput> => ({
  [`LANGFUSE_S3_${use}_BUCKET`]: "langfuse",
  [`LANGFUSE_S3_${use}_REGION`]: s3.env.S3_REGION,
  [`LANGFUSE_S3_${use}_ENDPOINT`]: s3.env.S3_ENDPOINT,
  [`LANGFUSE_S3_${use}_ACCESS_KEY_ID`]: s3.env.S3_ACCESS_KEY_ID,
  [`LANGFUSE_S3_${use}_SECRET_ACCESS_KEY`]: s3.env.S3_SECRET_ACCESS_KEY,
  [`LANGFUSE_S3_${use}_FORCE_PATH_STYLE`]: "true",
});

const shared: Record<string, EnvInput> = {
  NEXTAUTH_URL: publicUrl,
  DATABASE_URL: db.env.DATABASE_URL,
  CLICKHOUSE_URL: `http://${events.env.CLICKHOUSE_HOST}:${events.env.CLICKHOUSE_HTTP_PORT}`,
  CLICKHOUSE_MIGRATION_URL: `clickhouse://${events.env.CLICKHOUSE_HOST}:${events.env.CLICKHOUSE_PORT}`,
  CLICKHOUSE_USER: events.env.CLICKHOUSE_USER,
  CLICKHOUSE_PASSWORD: events.env.CLICKHOUSE_PASSWORD,
  CLICKHOUSE_CLUSTER_ENABLED: "false",
  REDIS_CONNECTION_STRING: cache.env.REDIS_URL,
  ...s3Env("EVENT_UPLOAD"),
  LANGFUSE_S3_EVENT_UPLOAD_PREFIX: "events/",
  ...s3Env("MEDIA_UPLOAD"),
  LANGFUSE_S3_MEDIA_UPLOAD_PREFIX: "media/",
  ...s3Env("BATCH_EXPORT"),
  LANGFUSE_S3_BATCH_EXPORT_ENABLED: "true",
  LANGFUSE_S3_BATCH_EXPORT_PREFIX: "exports/",
  LANGFUSE_S3_BATCH_EXPORT_EXTERNAL_ENDPOINT: s3PublicUrl,
};

const checkPassword = `if [ -n "\${LANGFUSE_INIT_USER_EMAIL}" ] && [ "\${#LANGFUSE_INIT_USER_PASSWORD}" -lt 8 ]; then echo "Your Langfuse password must be at least 8 characters. Set LANGFUSE_INIT_USER_PASSWORD on the langfuse service to a longer one and deploy again."; exit 1; fi`;

const app = service("langfuse", {
  image: "langfuse/langfuse:4",
  template: { id: "langfuse", version: 1 },
  preDeployCommand: checkPassword,
  healthcheck: { path: "/api/public/health", timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    PORT: "3000",
    HOSTNAME: "0.0.0.0",
    NEXTAUTH_SECRET: hex(32),
    SALT: { value: hex(32), exported: true },
    ENCRYPTION_KEY: { value: hex(32), exported: true },
    ...shared,
    LANGFUSE_S3_MEDIA_UPLOAD_ENDPOINT: s3PublicUrl,
    LANGFUSE_S3_MEDIA_UPLOAD_INTERNAL_ENDPOINT: s3.env.S3_ENDPOINT,
    AUTH_DISABLE_SIGNUP: "true",
    LANGFUSE_INIT_ORG_ID: "default",
    LANGFUSE_INIT_ORG_NAME: inputRef("ORGANIZATION"),
    LANGFUSE_INIT_USER_EMAIL: inputRef("ADMIN_EMAIL"),
    LANGFUSE_INIT_USER_NAME: inputRef("ADMIN_NAME"),
    LANGFUSE_INIT_USER_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const worker = service("worker", {
  image: "langfuse/langfuse-worker:4",
  after: ["langfuse"],
  healthcheck: { path: "/api/health", timeoutSeconds: 300 },
  env: {
    PORT: "3030",
    HOSTNAME: "0.0.0.0",
    SALT: ref("langfuse", "SALT"),
    ENCRYPTION_KEY: ref("langfuse", "ENCRYPTION_KEY"),
    ...shared,
  },
});

export default template({
  id: "langfuse",
  version: 1,
  requires: [],
  appVersion: "4",
  name: "Langfuse",
  description: "Self-hosted Langfuse, the open-source LLM observability platform and LangSmith alternative: tracing, evals and prompt management on PostgreSQL, ClickHouse, Redis and S3.",
  category: "ai",
  icon: "langfuse",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Your email",
      hint: "You sign in to Langfuse with this email. Put your own.",
      required: true,
      default: "owner@example.com",
    }),
    input.string("ADMIN_NAME", {
      label: "Your name",
      hint: "Shown on your Langfuse account.",
      required: true,
      default: "Owner",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Your password",
      hint: "At least 8 characters. Only used to create your account; change it later in Langfuse.",
    }),
    input.string("ORGANIZATION", {
      label: "Organization name",
      hint: "Your first Langfuse organization. Projects live inside it.",
      required: true,
      default: "My organization",
    }),
  ],
  services: [app, worker, db.service, cache.service, events.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...events.volumes, ...s3.volumes],
  groups: [group("Langfuse", ["langfuse", "worker", "postgres", "redis", "clickhouse", "s3"])],
});
