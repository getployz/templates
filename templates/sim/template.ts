import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["sim", "sim studio", "ai-agents", "agent-workflows", "workflow-builder", "rag", "llm", "ai"],
  website: "https://sim.ai",
  repository: "https://github.com/simstudioai/sim",
  docs: "https://docs.sim.ai/self-hosting",
  author: "getployz",
  primaryKeyword: "sim studio self hosted",
  secondaryKeywords: [
    "self host sim studio",
    "sim ai docker",
    "sim agent workflow builder",
    "deploy sim studio",
    "open source ai agent builder",
    "n8n alternative for ai agents",
  ],
  title: "Self-host Sim, the AI agent workflow builder, on your own server",
  summary: "Run Sim with PostgreSQL and pgvector on a server you rent: build AI agent workflows on a canvas, with knowledge bases, schedules, webhooks and APIs.",
  about: "Sim is a visual builder for AI agent workflows. You drop Agent, API, Function, Condition and integration blocks on a canvas, wire them together, and run the workflow by hand, on a schedule, from a webhook, or as an API or chat you deploy. Agents call the model you pick, use tools and other blocks, and search knowledge bases you fill with your own documents.\n\nHosting it yourself keeps your workflows, documents and provider keys on a server you own, with no per-seat or per-run fees. This template runs Sim's app, its realtime server for live editing, and its scheduler, with PostgreSQL and pgvector for workflows and knowledge-base vectors, Redis for queues and rate limits, and an S3-compatible store for uploaded files. Bring a model: an OpenAI, Anthropic or Gemini key, or Ollama on your own servers.",
  replaces: [
    {
      name: "Sim Pro",
      url: "https://sim.ai/pricing",
      price: "$25 per user a month, or $21 billed yearly",
    },
    {
      name: "Sim Max",
      url: "https://sim.ai/pricing",
      price: "$100 per user a month, or $85 billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Model calls are billed by your model provider.",
  },
  firstSteps: [
    "Open your Sim address, shown on the **sim** service in the dashboard, choose **Sign up** and create your account. Sim opens your workspace.",
    "Add a model key under **Settings**, then **BYOK**, such as OpenAI or Anthropic. With Ollama in the same environment, its models show up in the Agent block's model list instead.",
    "Open the **default-agent** workflow, connect an **Agent** block to **Start**, pick a model, write a system prompt, and choose **Run**.",
    "Make a **Knowledge base** from **Knowledge bases**, upload a document, and add the **Knowledge** block to your workflow so the agent answers from it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Sim free?",
      a: "Yes. Sim is open source under the Apache 2.0 license, with no limit on workflows, runs or users, so you pay for the server and the model calls your provider bills you. A few enterprise features, such as SSO and access control, sit under a separate Sim Enterprise license and need a subscription for production use.",
    },
    {
      q: "Who can sign up to my Sim?",
      a: "Anyone who reaches its address can create an account and get their own workspace. Once your team has signed up, close sign-up: on the **sim** service add the variable `REGISTRATION_MODE` with the value `closed` and deploy. Invite more people to your workspace from its settings.",
    },
    {
      q: "How do I reset a forgotten password?",
      a: "Sim sends no email in this template, so **Forgot password?** shows that password reset is unavailable. To turn it on, give the **sim** service a mail provider and deploy: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `FROM_EMAIL_ADDRESS` for any SMTP server, or `RESEND_API_KEY` with `FROM_EMAIL_ADDRESS` for Resend. Seal the password or key.",
    },
    {
      q: "Can Sim use Ollama on my own servers?",
      a: "Yes. Add the Ollama template to the same environment and enter `http://ollama:11434` as the Ollama address when you install Sim, or later as the `OLLAMA_URL` variable on the **sim** service. Its pulled models show up in the Agent block's model list. To embed knowledge bases with Ollama too, add `nomic-embed-text` to the ollama service's `PULL_MODELS` variable, then add `KB_EMBEDDING_MODEL` with `ollama/nomic-embed-text` and `EMBEDDING_OUTPUT_DIMS` with `768` on the **sim** service, and deploy before you create a knowledge base.",
    },
    {
      q: "What does a knowledge base need?",
      a: "An embedding model. By default Sim embeds documents with OpenAI's `text-embedding-3-small`, using the OpenAI key from **Settings**, then **BYOK**. Ollama works too (see above). The vectors are stored in the template's PostgreSQL with pgvector, so there's no separate vector database to run.",
    },
    {
      q: "Why is there a realtime service with its own address?",
      a: "The workflow editor keeps a live connection to Sim's realtime server, which syncs edits between everyone in the workflow. Your browser connects to it directly, so it has its own https address. It only accepts browsers signed in to your Sim.",
    },
    {
      q: "Where are my workflows and files kept?",
      a: "Workflows, runs, logs, accounts and knowledge-base vectors live in PostgreSQL. Uploaded files and knowledge-base documents live in the **s3** service, an S3-compatible store with its own address so your browser can upload straight to it. Both keep their data on volumes that survive redeploys, and Ployz snapshots them every hour.",
    },
    {
      q: "Why is the Chat home page off?",
      a: "Sim's Chat home and its Copilot run on Sim's hosted agent and need a Copilot API key from sim.ai. Without one, the template turns them off so the workspace opens on your workflows. To turn them on, add `COPILOT_API_KEY` as a Sealed variable on the **sim** service, delete `NEXT_PUBLIC_CHAT_DISABLED`, and deploy. Workflows, agents and knowledge bases don't need it.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: [
    "ollama",
    "litellm",
    "n8n",
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 2041,
    services: {
      sim: 1723,
      realtime: 84,
      cron: 14,
      postgres: 75,
      redis: 7,
      s3: 138,
    },
    diskMb: 26,
  },
};

import { group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const version = 1;
const image = (name: string) => `ghcr.io/simstudioai/${name}:v0.9.83`;

/** Sim stores knowledge-base vectors with pgvector, which the VectorChord build of the shared PostgreSQL block ships. */
const db = postgres("postgres", { database: "sim", vectorchord: true });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "sim,sim-execution-files", public: true });

const app = service("sim", {
  image: image("simstudio"),
  template: { id: "sim", version },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    NEXT_TELEMETRY_DISABLED: "1",
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    NEXT_PUBLIC_APP_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    BETTER_AUTH_SECRET: { value: hex(32), exported: true },
    ENCRYPTION_KEY: { value: hex(32), exported: true },
    INTERNAL_API_SECRET: { value: hex(32), exported: true },
    API_ENCRYPTION_KEY: hex(32),
    CRON_SECRET: { value: hex(32), exported: true },
    SOCKET_SERVER_URL: "http://${{ realtime.PLOYZ_PRIVATE_DOMAIN }}:3002",
    NEXT_PUBLIC_SOCKET_URL: "https://${{ realtime.PLOYZ_PUBLIC_DOMAIN }}",
    NEXT_PUBLIC_CHAT_DISABLED: "true",
    OLLAMA_URL: inputRef("OLLAMA_URL"),
    STORAGE_PROVIDER: "s3",
    S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    S3_FORCE_PATH_STYLE: "true",
    S3_BUCKET_NAME: "sim",
    S3_EXECUTION_FILES_BUCKET_NAME: "sim-execution-files",
    AWS_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    AWS_REQUEST_CHECKSUM_CALCULATION: "WHEN_REQUIRED",
  },
});

const realtime = service("realtime", {
  image: image("realtime"),
  healthcheck: { path: "/health", port: 3002, timeoutSeconds: 300 },
  public: { port: 3002 },
  preDeployCommand: ["sh", "-c", "cd /app/packages/db && exec bun run ./scripts/migrate.ts"],
  preDeployTimeout: 1800,
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    NEXT_PUBLIC_APP_URL: ref("sim", "NEXT_PUBLIC_APP_URL"),
    BETTER_AUTH_URL: ref("sim", "NEXT_PUBLIC_APP_URL"),
    BETTER_AUTH_SECRET: ref("sim", "BETTER_AUTH_SECRET"),
    INTERNAL_API_SECRET: ref("sim", "INTERNAL_API_SECRET"),
    ENCRYPTION_KEY: ref("sim", "ENCRYPTION_KEY"),
  },
});

const cron = service("cron", {
  image: image("cron"),
  healthcheck: { command: ["pgrep", "-f", "/usr/local/bin/supercronic"], timeoutSeconds: 120 },
  env: {
    SIM_URL: "http://${{ sim.PLOYZ_PRIVATE_DOMAIN }}:3000",
    CRON_SECRET: ref("sim", "CRON_SECRET"),
    TZ: "UTC",
  },
});

export default template({
  id: "sim",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.9",
  name: "Sim",
  description: "Build AI agent workflows on a canvas, with knowledge bases on PostgreSQL and pgvector, schedules, webhooks and APIs.",
  category: "ai",
  icon: "sim",
  inputs: [
    input.string("OLLAMA_URL", {
      label: "Ollama address",
      hint: "Optional. The address of an Ollama server for local models, such as http://ollama:11434 for the Ollama template in the same environment.",
      required: false,
    }),
  ],
  services: [app, realtime, cron, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [...db.configs, ...s3.configs],
  groups: [group("Sim", ["sim", "realtime", "cron", "postgres", "redis", "s3"])],
});
