import { group, hex, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const appVersion = "v1.0.58";

const db = postgres("postgres", { database: "skyvern" });

/** Where Skyvern writes the organization API key it creates on its first start; the UI server reads it from the same volume. */
const credentialsFile = "/data/.skyvern/credentials.toml";

/**
 * Skyvern's API and its browser: a headful Chromium on a virtual display, driven by an LLM. It migrates its database and,
 * on its first start, creates the organization and its API key in `credentialsFile`. Screenshots, recordings and
 * downloads stay on the shared volume and reach the browser as links the API signs itself, so no file server is public.
 */
const api = service("skyvern", {
  image: `public.ecr.aws/skyvern/skyvern:${appVersion}`,
  template: { id: "skyvern", version },
  healthcheck: { path: "/api/v1/heartbeat", port: 8000, timeoutSeconds: 300 },
  public: { port: 8000 },
  env: {
    DATABASE_STRING: `postgresql+psycopg://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    SECRET_KEY: hex(32),
    ENABLE_ENCRYPTION: "true",
    ENCRYPTOR_AES_SECRET_KEY: hex(32),
    ARTIFACT_URL_SIGNING_SECRET: hex(32),
    ARTIFACT_CONTENT_HMAC_KEYRING:
      '{"current_kid":"ployz","keys":{"ployz":{"secret":"${{ ARTIFACT_URL_SIGNING_SECRET }}","created_at":"2026-12-18"}}}',
    SKYVERN_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SKYVERN_CREDENTIALS_FILE: credentialsFile,
    ARTIFACT_STORAGE_PATH: "/data/artifacts",
    VIDEO_PATH: "/data/videos",
    HAR_PATH: "/data/har",
    LOG_PATH: "/data/log",
    DOWNLOAD_PATH: "/data/downloads",
    BROWSER_SESSION_BASE_PATH: "/data/browser_sessions",
    CREDENTIAL_VAULT_TYPE: "skyvern",
    ENABLE_LOCAL_CREDENTIAL_VAULT: "true",
    LOCAL_CREDENTIAL_VAULT_PATH: "/data/credential_vault",
    BROWSER_TYPE: "chromium-headful",
    BROWSER_STREAMING_MODE: "cdp",
    ENABLE_CODE_BLOCK: "true",
    ENABLE_OPENAI_COMPATIBLE: "true",
    OPENAI_COMPATIBLE_API_BASE: inputRef("LLM_API_BASE"),
    OPENAI_COMPATIBLE_MODEL_NAME: inputRef("LLM_MODEL"),
    OPENAI_COMPATIBLE_API_KEY: inputRef("LLM_API_KEY"),
    OPENAI_COMPATIBLE_SUPPORTS_VISION: "true",
    LLM_KEY: "OPENAI_COMPATIBLE",
    SKYVERN_TELEMETRY: "false",
    LOG_RAW_API_REQUESTS: "false",
  },
});

/**
 * The web UI. Its server reads the organization API key from the shared volume and hands each visitor a short-lived
 * session for it, so the UI has no sign-in of its own and sits behind the Ployz login. The browser calls the API on
 * the skyvern service's public address with that session; the UI server mints it over the private network.
 */
const ui = service("ui", {
  image: `public.ecr.aws/skyvern/skyvern-ui:${appVersion}`,
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 120 },
  public: {
    port: 8080,
    login: true,
    appAuthOff:
      "Skyvern's open-source UI has no accounts: its server signs every visitor in to the organization with the API key it reads from the shared volume. The template puts the UI behind the Ployz login.",
  },
  env: {
    SKYVERN_CREDENTIALS_FILE: credentialsFile,
    SKYVERN_API_BASE_URL: "http://${{ skyvern.PLOYZ_PRIVATE_DOMAIN }}:8000/api/v1",
    VITE_API_BASE_URL: "https://${{ skyvern.PLOYZ_PUBLIC_DOMAIN }}/api/v1",
    VITE_WSS_BASE_URL: "wss://${{ skyvern.PLOYZ_PUBLIC_DOMAIN }}/api/v1",
    VITE_BROWSER_STREAMING_MODE: "cdp",
    VITE_ENABLE_CODE_BLOCK: "true",
  },
});

export default template({
  id: "skyvern",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion,
  name: "Skyvern",
  description: "An open-source AI agent that runs browser tasks from a plain-language prompt, with a web UI, workflows and an API, on PostgreSQL.",
  category: "ai",
  icon: "skyvern",
  inputs: [
    input.string("LLM_API_BASE", {
      label: "LLM API base URL",
      hint: "The OpenAI-compatible API address of your model provider, starting with https:// or http://, such as https://api.openai.com/v1, https://openrouter.ai/api/v1 or https://generativelanguage.googleapis.com/v1beta/openai.",
      required: true,
      default: "https://api.openai.com/v1",
      pattern: "https?://.+",
    }),
    input.string("LLM_MODEL", {
      label: "LLM model",
      hint: "A model that reads images, written the way your provider names it, such as gpt-5.5 on OpenAI. Letters, numbers and the characters . : / _ @ - only.",
      required: true,
      pattern: "[A-Za-z0-9._:/@-]+",
    }),
    input.secret("LLM_API_KEY", {
      label: "LLM API key",
      hint: "Your provider's API key. Skyvern calls the model with it on every step of a run. For a provider that needs no key, such as Ollama, enter any text.",
    }),
  ],
  services: [api, ui, db.service],
  volumes: [
    volume(
      "data",
      [
        { service: "skyvern", path: "/data" },
        { service: "ui", path: "/data" },
      ],
      { sizeGb: 10, sharedWrites: true },
    ),
    ...db.volumes,
  ],
  groups: [group("Skyvern", ["skyvern", "ui", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["skyvern", "browser automation", "ai agent", "rpa", "playwright", "llm", "web scraping", "workflows", "postgres"],
  website: "https://www.skyvern.com",
  repository: "https://github.com/Skyvern-AI/skyvern",
  docs: "https://www.skyvern.com/docs/self-hosted/overview",
  author: "getployz",
  license: "AGPL-3.0-only",
  primaryKeyword: "skyvern self hosted",
  secondaryKeywords: [
    "self host skyvern",
    "skyvern docker",
    "skyvern docker compose",
    "deploy skyvern",
    "open source browser automation agent",
    "ai browser automation self hosted",
  ],
  title: "Self-host Skyvern: an open-source AI browser automation agent",
  summary: "Run Skyvern on your own server: an AI agent that fills forms, logs in and downloads files in a real browser from a plain-language prompt, with a UI and API.",
  about:
    "Skyvern automates websites with an AI agent instead of brittle scripts. You give it a URL and a goal in plain language, such as \"find the cheapest flight\" or \"download last month's invoice\", and it opens the page in a real Chromium, looks at a screenshot, decides what to click and type, and keeps going until the goal is met. Because it reads the page like a person does, the same task keeps working when a site's layout changes. For repeat jobs you chain steps into workflows with loops, file downloads, data extraction to JSON and logins from its credential vault, then run them on a schedule or through the API.\n\nThis template runs the same services as Skyvern's Docker Compose file: the Skyvern API with its browser, the web UI and PostgreSQL. The UI sits behind your Ployz login, because Skyvern's open-source edition has no accounts of its own, and you watch every run live in it. Skyvern needs a language model that can read images: you give its OpenAI-compatible address, model name and API key in the install form, and every prompt, task and AI step in a workflow uses it.",
  replaces: [
    {
      name: "Skyvern Cloud Pro",
      url: "https://www.skyvern.com/pricing",
      price: "$149 a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Your LLM provider bills you for the model Skyvern calls on each step of a run.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the skyvern-ui service in the dashboard and choose **Continue with Ployz**.",
    "Skyvern opens on its home page. The banner at the top saying **Unable to verify Skyvern API key** is a check meant for a Skyvern on your own laptop, and you can ignore it.",
    "On **Home**, type a task such as \"Go to news.ycombinator.com and tell me the title of the top story\" and run it. Skyvern opens the page in its browser with the model you chose at install, you watch it live, and it shows the answer and a recording when it's done.",
    "For a repeat job, open **Agents** → **New Agent** and chain blocks that open a page, log in, extract data or download files, then run it from its page or on a schedule under **Schedules**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Skyvern free?",
      a: "Yes. Skyvern is open source under the AGPL-3.0 license, and the self-hosted edition has no run or step limits. You pay for your server and for the language model it calls, which is usually a few cents per run. Some features of Skyvern Cloud, such as its anti-bot browsers, CAPTCHA solving and proxy network, aren't in the open-source edition.",
    },
    {
      q: "Which language models work with Skyvern?",
      a: "Any model that takes images and has an OpenAI-compatible API, because Skyvern decides each step from a screenshot of the page: OpenAI, OpenRouter, Gemini's OpenAI endpoint, LiteLLM, vLLM or Ollama. You set its address, name and key in the install form. To switch later, change OPENAI_COMPATIBLE_API_BASE, OPENAI_COMPATIBLE_MODEL_NAME and OPENAI_COMPATIBLE_API_KEY on the skyvern service's **Variables** tab and deploy. Home prompts, tasks and AI blocks all need the model; a workflow made only of **Go to URL** and **Code** blocks runs without it. Bigger models finish more tasks: Skyvern's own docs use GPT-5-class and Claude Opus-class models. Small local models are slow on a server without a GPU and often lose their way on multi-step tasks.",
    },
    {
      q: "Who can use the Skyvern UI?",
      a: "Only people who can sign in to your Ployz organization. Skyvern's open-source UI has no accounts: its server signs every visitor in to Skyvern's single organization, so the template puts it behind the Ployz login and **Continue with Ployz** opens it. Everyone who gets in sees the same agents, runs and saved credentials.",
    },
    {
      q: "Can I call Skyvern from code or an AI agent?",
      a: "Yes, through its REST API on the address shown on the skyvern service, such as `POST /v1/run/tasks` with `{\"prompt\": \"…\", \"url\": \"…\"}`. Requests carry an `x-api-key` header. **Settings** → **API Key** in the UI shows a browser session token you can copy that works for an hour, which is enough to try the API, the Python and TypeScript SDKs or Skyvern's MCP server. Skyvern's open-source edition doesn't show its long-lived organization key in the UI: Skyvern creates it on the first start and keeps it on the skyvern-data volume, for its own UI to use.",
    },
    {
      q: "How do I let Skyvern log in to websites?",
      a: "Save the login under **Credentials** in the Skyvern UI, with a TOTP secret if the site asks for a one-time code, and pick it in a workflow's login block. Skyvern keeps it encrypted in its own vault on the skyvern-data volume and types it into the page for the agent, so the password isn't sent to the language model. Bitwarden, 1Password and Azure Key Vault also work, from **Settings**.",
    },
    {
      q: "Can I watch what the agent is doing?",
      a: "Yes. While a task runs, its page in the UI streams the browser live, and **Take control** lets you click and type in it yourself if it gets stuck. Afterwards each run keeps a recording, a screenshot of every step and the model's reasoning for each action.",
    },
    {
      q: "Where is my data stored?",
      a: "Agents, workflows, runs and settings are in PostgreSQL, on the skyvern-postgres service's volume. Screenshots, recordings, downloaded files, browser profiles and the encrypted credential vault are on the 10 GB skyvern-data volume, which the skyvern and skyvern-ui services share, so both run on one server. Grow the volume any time in the dashboard under its **Settings** → **Storage limit** → **Grow**.",
    },
    {
      q: "What does a Skyvern run need from my server?",
      a: "Memory, mostly. Skyvern runs a full Chromium for each task, so plan on 4 GB for one task at a time and add about 1 GB for each task you run at once. Pages load from your server's own IP address, with no proxy rotation or CAPTCHA solving, so sites that block data-centre traffic may refuse it.",
    },
  ],
  pairsWith: ["n8n", "crawl4ai", "browserless", "litellm"],
  verified: "2026-12-18",
};
