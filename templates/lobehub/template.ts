import type { TemplateMeta } from "../../src/meta.ts";
import { base64, config, group, hex, input, inputRef, ollama, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";
import { searxngService } from "../searxng/searxng.ts";

const version = 1;
const chatModel = inputRef("CHAT_MODEL");

const db = postgres("postgres", { database: "lobehub", vectorchord: true });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "lobehub", public: true });
const llm = ollama("ollama", { models: `bge-m3 ${chatModel}`, sizeGb: 10 });
const search = searxngService("searxng", { access: "internal", configKey: "searxng-config" });

const startScript = config(
  "start",
  [
    {
      name: "start.mjs",
      content: `import { checkPrimeSync, createHmac, createPrivateKey } from "node:crypto";

const seed = process.env.JWKS_SEED;
const bytes = (label, length) =>
  Buffer.concat(Array.from({ length: Math.ceil(length / 32) }, (_, i) => createHmac("sha256", seed).update(\`\${label}/\${i}\`).digest())).subarray(0, length);
const e = 65537n;
const prime = (label) => {
  for (let i = 0; ; i++) {
    const candidate = bytes(\`\${label}/\${i}\`, 128);
    candidate[0] |= 0xc0;
    candidate[127] |= 1;
    const p = BigInt(\`0x\${candidate.toString("hex")}\`);
    if ((p - 1n) % e !== 0n && checkPrimeSync(p, { checks: 64 })) return p;
  }
};
const inverse = (a, m) => {
  let [r0, r1, s0, s1] = [a % m, m, 1n, 0n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1, s0, s1] = [r1, r0 - q * r1, s1, s0 - q * s1];
  }
  return ((s0 % m) + m) % m;
};
const b64 = (n) => {
  const hex = n.toString(16);
  return Buffer.from(hex.length % 2 ? \`0\${hex}\` : hex, "hex").toString("base64url");
};
const p = prime("p");
const q = prime("q");
const d = inverse(e, (p - 1n) * (q - 1n));
const key = { kty: "RSA", n: b64(p * q), e: b64(e), d: b64(d), p: b64(p), q: b64(q), dp: b64(d % (p - 1n)), dq: b64(d % (q - 1n)), qi: b64(inverse(q, p)) };
createPrivateKey({ key, format: "jwk" });
process.env.JWKS_KEY = JSON.stringify({ keys: [{ ...key, alg: "RS256", use: "sig", kid: bytes("kid", 8).toString("hex") }] });
delete process.env.JWKS_SEED;
await import("/app/startServer.js");
`,
    },
  ],
  [{ service: "lobehub", path: "/etc/lobehub" }],
);

const app = service("lobehub", {
  image: "lobehub/lobehub:2.3.9",
  template: { id: "lobehub", version },
  startCommand: ["/etc/lobehub/start.mjs"],
  healthcheck: { path: "/api/auth/ok", port: 3210, timeoutSeconds: 300 },
  public: { port: 3210 },
  env: {
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    INTERNAL_APP_URL: "http://localhost:3210",
    DATABASE_URL: db.env.DATABASE_URL,
    KEY_VAULTS_SECRET: base64(24),
    AUTH_SECRET: hex(32),
    JWKS_SEED: hex(32),
    AUTH_ALLOWED_EMAILS: inputRef("OWNER_EMAIL"),
    REDIS_URL: cache.env.REDIS_URL,
    REDIS_PREFIX: "lobehub",
    S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    S3_INTERNAL_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_BUCKET: "lobehub",
    S3_REGION: s3.env.S3_REGION,
    S3_ENABLE_PATH_STYLE: "1",
    S3_SET_ACL: "0",
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    LLM_VISION_IMAGE_USE_BASE64: "1",
    FTS_SEARCH_PROVIDER: "pg_like",
    OLLAMA_PROXY_URL: llm.env.OLLAMA_BASE_URL,
    OLLAMA_MODEL_LIST: `+${chatModel}`,
    DEFAULT_AGENT_CONFIG: `model=${chatModel};provider=ollama`,
    SYSTEM_AGENT: `default=ollama/${chatModel}`,
    DEFAULT_FILES_CONFIG: "embedding_model=ollama/bge-m3",
    SEARXNG_URL: ref("searxng", "SEARXNG_URL"),
  },
});

export default template({
  id: "lobehub",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.3",
  name: "LobeHub (LobeChat)",
  description: "LobeChat's server-database edition: a polished AI chat and agent workspace with Ollama, a knowledge base, web search and S3 file storage.",
  category: "ai",
  icon: "lobehub",
  inputs: [
    input.string("OWNER_EMAIL", {
      label: "Your email",
      hint: "Only this address can create an account, so strangers who find the address can't sign up and use your models; sign up soon after it deploys. Add teammates later in AUTH_ALLOWED_EMAILS, separated by commas.",
      required: true,
      format: "email",
    }),
    input.string("CHAT_MODEL", {
      label: "Chat model",
      hint: "The Ollama model new chats start with, downloaded after Ollama starts. Letters, digits, dots, dashes, underscores, colons and slashes only.",
      default: "qwen2.5:1.5b",
      pattern: "[A-Za-z0-9._:/-]+",
    }),
  ],
  services: [app, db.service, cache.service, s3.service, llm.service, search.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes, ...llm.volumes],
  configs: [startScript, ...search.configs],
  groups: [group("LobeHub", ["lobehub", "postgres", "redis", "s3", "ollama", "searxng"])],
});

export const meta: TemplateMeta = {
  tags: ["lobehub", "lobechat", "lobe-chat", "chatgpt-alternative", "ai", "llm", "ollama", "agents", "knowledge-base"],
  website: "https://lobehub.com",
  repository: "https://github.com/lobehub/lobehub",
  docs: "https://lobehub.com/docs/self-hosting/platform/docker-compose",
  author: "getployz",
  primaryKeyword: "lobechat self hosted",
  secondaryKeywords: [
    "lobechat docker",
    "lobehub self hosted",
    "lobechat database",
    "lobechat ollama",
    "self hosted chatgpt",
  ],
  title: "Self-host LobeChat (LobeHub) with its database on your own server",
  summary: "Run LobeHub, formerly LobeChat, with PostgreSQL, S3 storage, Ollama and web search: accounts, a knowledge base and chats synced across devices.",
  about: "LobeHub, the app that began as LobeChat, is a polished chat and agent workspace for AI models. It talks to OpenAI, Anthropic, Google, DeepSeek, OpenRouter, Ollama and dozens of other providers, and adds agents with their own prompts and tools, a knowledge base you can ask questions about, file and image uploads, web search, and an agent marketplace.\n\nThis template runs the server-database edition, the one that keeps accounts, chats and files on your server and syncs them across browsers and devices. It runs on PostgreSQL with pgvector for the knowledge base, S3 storage for uploads, Redis, SearXNG for web search, and Ollama, so it answers with a local model as soon as it starts, with no API key.",
  replaces: [
    {
      name: "ChatGPT Plus",
      url: "https://openai.com/chatgpt/pricing/",
      price: "$20 a month per person",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 60,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. It runs local models up to about 3B parameters on CPU; models from an API provider need no more server.",
  },
  firstSteps: [
    "Open your LobeHub address, shown on the lobehub service in the dashboard, and choose **Sign up now**. Sign up with the email you entered at install: only that address can create an account. No email is set up, so there's no verification email to wait for.",
    "Go through LobeHub's short welcome: your language, your name and your interests. When it offers agents to add, choose **Skip for now**.",
    "Reload the page once, then send your first message. New chats use Ollama with `qwen2.5:1.5b`, which Ollama downloads after it starts, so the first answer can take a minute. Right after sign-up, LobeHub may try to reach Ollama from your browser and show an Ollama setup card instead of an answer; if it does, let the page finish loading, reload once more and send the message again.",
    "Ask about a document: choose **+** in the message box, then **Upload file or image**, pick a PDF, Word or text file, and ask a question about it. To keep documents for later, add them to a knowledge base under **Library**.",
  ],
  faqs: [
    {
      q: "Is LobeChat the same as LobeHub?",
      a: "Yes. LobeChat is now called LobeHub, and its repository and Docker image moved to `lobehub/lobehub`. This template runs the server-database edition, the one most guides call \"LobeChat database\": accounts, chats, agents and files live on your server, so they follow you to every browser and device. The older client-only edition kept everything in one browser.",
    },
    {
      q: "Is self-hosted LobeHub free?",
      a: "Yes. You pay only for the server, and local models on Ollama cost nothing per message; an API you connect, such as OpenAI or Anthropic, bills you as usual. LobeHub's license is Apache 2.0 with extra terms: running it for yourself, your team or your business is allowed, but distributing a modified version needs a commercial license from LobeHub.",
    },
    {
      q: "Who can sign up to my LobeHub?",
      a: "Only the email address you entered at install, through `AUTH_ALLOWED_EMAILS` on the lobehub service. Anyone else who finds the address gets \"This email cannot be used to sign up\". To let teammates in, add their addresses, or a whole domain such as `example.com`, to `AUTH_ALLOWED_EMAILS`, separated by commas, and deploy. LobeHub keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add OpenAI, Anthropic or another provider?",
      a: "Each person can add their own key in LobeHub under **Settings** → **Provider**; LobeHub encrypts it with the generated `KEY_VAULTS_SECRET`. To give everyone a provider, set its key as a Sealed variable on the lobehub service, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `DEEPSEEK_API_KEY` or `OPENROUTER_API_KEY`, and deploy.",
    },
    {
      q: "Which local models can I run?",
      a: "Any model in the [Ollama library](https://ollama.com/library) that fits your server's memory; on a CPU server, models up to about 3B parameters answer at a readable speed. Add its name to `PULL_MODELS` on the ollama service and to `OLLAMA_MODEL_LIST` on the lobehub service, as `+qwen2.5:1.5b,+llama3.2:3b`, and deploy. Keep `bge-m3` in `PULL_MODELS`: LobeHub embeds your files with it.",
    },
    {
      q: "How do file questions and knowledge bases work?",
      a: "An uploaded file goes to the S3 store. LobeHub then splits it into chunks, embeds each one with the `bge-m3` model on Ollama, and keeps the vectors in PostgreSQL with pgvector, so it can hand the model the parts that match your question. `bge-m3` makes the 1,024-number vectors LobeHub's database expects; a smaller embedding model such as `nomic-embed-text` fails with \"Embedding failed\".",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Your browser uploads files straight to S3 and opens them through short-lived signed links, so the store has to be reachable from outside your servers. Every request needs the store's generated keys or a signed link, so nobody can list or read your files without one. LobeHub itself talks to the store on its private address.",
    },
    {
      q: "Why don't password-reset emails arrive?",
      a: "The template doesn't set up email, so LobeHub can't send reset links and logs only that SMTP isn't set up, never the link. To turn email on, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASS` and `SMTP_FROM` to the lobehub service and deploy. With email working you can also set `AUTH_EMAIL_VERIFICATION` to `1`, so new accounts must confirm their address.",
    },
    {
      q: "Where are my chats and files kept?",
      a: "Accounts, chats, agents, settings and file vectors are in the PostgreSQL service, and uploaded files in the S3 store. Redis holds sessions and caches, Ollama keeps its models on its own volume, and SearXNG searches the web for LobeHub's web-search skill. The lobehub service keeps nothing on disk, so it can move between servers. Message search uses plain PostgreSQL matching (`FTS_SEARCH_PROVIDER=pg_like`), since this database has no ParadeDB extension.",
    },
  ],
  license: "LicenseRef-LobeHub-Community-License",
  verified: "2026-12-18",
  licenseNote: "LobeHub's license is Apache 2.0 with extra conditions, so it isn't OSI open source: you can run it for any purpose, including commercially, but distributing a modified version needs a commercial license from LobeHub.",
  pairsWith: ["ollama", "litellm", "searxng"],
};
