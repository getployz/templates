import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["paperclip", "ai-agents", "agent-orchestration", "claude-code", "codex", "multi-agent", "ai"],
  website: "https://paperclip.ing",
  repository: "https://github.com/paperclipai/paperclip",
  docs: "https://docs.paperclip.ing",
  author: "getployz",
  primaryKeyword: "paperclip self hosted",
  secondaryKeywords: [
    "self host paperclip",
    "paperclip ai docker",
    "paperclip agent orchestration",
    "deploy paperclip",
    "paperclip ai server",
    "run claude code agents on a server",
  ],
  title: "Self-host Paperclip, the AI agent orchestrator, on your own server",
  summary: "Run Paperclip with PostgreSQL on a server you rent: an org chart of AI agents on Claude Code, Codex and more, with tasks, budgets and reviews.",
  about: "Paperclip runs a team of AI agents like a company. You give each agent a role on an org chart and a monthly budget, then hand it tasks. Each agent works in its own runtime, such as Claude Code, Codex, Gemini CLI or OpenCode, attaches what it did to the task, and passes it to a reviewer when you ask for one. Every comment, approval and dollar spent stays on the task.\n\nRunning it on a server you rent keeps your agents working while your laptop is closed, and keeps their workspaces, transcripts and keys on a disk you own. This template runs the official Paperclip image, with the Claude, Codex and OpenCode CLIs built in, in its authenticated mode behind an https address. Companies, tasks and runs live in PostgreSQL, and agent workspaces and their CLI sign-ins live on a volume. You bring the model: a Claude or ChatGPT subscription, an API key, or a gateway such as OpenRouter or LiteLLM.",
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 60,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026; the Paperclip image alone is about 17 GB, so pick a plan with at least 60 GB of disk. Model calls are billed by your model provider or subscription.",
  },
  firstSteps: [
    "Open your Paperclip address, shown on the service in the dashboard, choose **Sign in / Create account** and create your account.",
    "Choose **Claim this instance**. The first account to claim it becomes the instance admin, so do it right after the deploy.",
    "Name your organization and your first agent, such as a CEO, then connect a model: sign in with a Claude or ChatGPT subscription, paste an API key, or choose **Use a custom gateway** for OpenRouter-style endpoints.",
    "Choose **Get started**, then **New task**: describe the first piece of work and assign it to your agent. It picks the task up within a minute and posts what it did on the task.",
  ],
  faqs: [
    {
      q: "Is self-hosted Paperclip free?",
      a: "Yes. Paperclip is open source under the MIT license, with no seat fees and no limit on agents or companies, so you pay for the server and for the model calls your provider or subscription bills you.",
    },
    {
      q: "Which agents and models can Paperclip run?",
      a: "The image ships with the Claude Code, Codex and OpenCode CLIs, so Claude Code and Codex agents work out of the box with a Claude or ChatGPT subscription or an API key. Paperclip also runs Gemini CLI, Cursor, Hermes and other runtimes, and HTTP agents you host yourself. For OpenRouter, LiteLLM or another gateway, choose **Use a custom gateway** when you connect a model and enter its https address.",
    },
    {
      q: "Who can sign in to my Paperclip?",
      a: "Anyone can create an account on its address, but an account sees nothing until someone invites it to an organization. The first account to choose **Claim this instance** becomes the instance admin, so claim it right after the deploy. Invite your team from the organization's settings. To stop new sign-ups entirely, add the variable `PAPERCLIP_AUTH_DISABLE_SIGN_UP` with the value `true` on the paperclip service and deploy.",
    },
    {
      q: "Where are my agents' workspaces and sign-ins kept?",
      a: "On the service's volume, mounted at `/paperclip`: each agent's workspace and git checkouts, the Claude and Codex CLI sign-ins, uploaded files and Paperclip's hourly database backups. Companies, agents, tasks and run history live in PostgreSQL. Both survive redeploys and image updates, and Ployz snapshots the volumes every hour.",
    },
    {
      q: "Can my agents use Ollama or LiteLLM on my own servers?",
      a: "Yes, through a gateway with an https address. Add the LiteLLM template, give it a public domain, and connect it in Paperclip with **Use a custom gateway**: enter its address and a LiteLLM virtual key. Paperclip's own gateway check refuses plain-http addresses other than localhost, so a private `http://litellm:4000` address doesn't work.",
    },
    {
      q: "How do I keep my agents' spending in check?",
      a: "Give each agent a monthly budget under its **Budgets** tab. Paperclip records the tokens and cost of every run, and pauses an agent that reaches its budget. A subscription sign-in has no per-call cost, so its runs show as zero.",
    },
  ],
  license: "MIT",
  pairsWith: [
    "litellm",
    "openclaw",
    "n8n",
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1610,
    services: {
      paperclip: 1147,
      postgres: 463,
    },
    diskMb: 42,
  },
};

import { group, hex, postgres, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const db = postgres("postgres", { database: "paperclip" });

const app = service("paperclip", {
  image: "ghcr.io/paperclipai/paperclip:2026.1214",
  template: { id: "paperclip", version },
  healthcheck: { command: ["curl", "-fsS", "-o", "/dev/null", "http://localhost:3100/api/ready"], timeoutSeconds: 300 },
  public: { port: 3100 },
  stopGracePeriod: 90,
  env: {
    PORT: "3100",
    DATABASE_URL: db.env.DATABASE_URL,
    PAPERCLIP_DEPLOYMENT_MODE: "authenticated",
    PAPERCLIP_DEPLOYMENT_EXPOSURE: "private",
    PAPERCLIP_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PAPERCLIP_ALLOWED_HOSTNAMES: "${{ PLOYZ_PRIVATE_DOMAIN }}",
    PAPERCLIP_AUTH_RATE_LIMIT_ENABLED: "true",
    BETTER_AUTH_SECRET: hex(32),
    PAPERCLIP_AGENT_JWT_SECRET: hex(32),
    PAPERCLIP_SECRETS_MASTER_KEY: hex(32),
    PAPERCLIP_TOOL_ACTION_SIGNING_SECRET: hex(32),
    PAPERCLIP_ACPX_PROVIDER_PACKAGE_ROOT: "/opt/paperclip-runner/provider-pack",
    PAPERCLIP_ACPX_PROVIDER_PACKAGE_MANIFEST: "/opt/paperclip-runner/provider-pack/package.json",
  },
});

export default template({
  id: "paperclip",
  version,
  appVersion: "2026.1214",
  name: "Paperclip",
  description: "Run a team of AI agents on Claude Code, Codex and more, with an org chart, tasks, budgets and reviews.",
  category: "ai",
  icon: "paperclip",
  services: [app, db.service],
  volumes: [volume("paperclip-data", [{ service: "paperclip", path: "/paperclip" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("Paperclip", ["paperclip", "postgres"])],
});
