import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const app = service("9router", {
  image: "decolua/9router:0.6.3",
  template: { id: "9router", version },
  healthcheck: { path: "/api/health", port: 20128, timeoutSeconds: 120 },
  public: { port: 20128 },
  env: {
    INITIAL_PASSWORD: inputRef("DASHBOARD_PASSWORD"),
    JWT_SECRET: hex(32),
    API_KEY_SECRET: hex(32),
    MACHINE_ID_SALT: hex(16),
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "9router",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.6",
  name: "9Router",
  description: "An AI gateway for coding tools: one OpenAI- and Anthropic-compatible endpoint that routes Claude Code, Codex, Cursor and others across 40+ providers with fallback.",
  category: "ai",
  icon: "9router",
  inputs: [
    input.secret("DASHBOARD_PASSWORD", {
      label: "Dashboard password",
      hint: "You sign in to the 9Router dashboard with this password. At least 12 characters.",
      minLength: 12,
    }),
  ],
  services: [app],
  volumes: [volume("data", [{ service: "9router", path: "/app/data" }], { sizeGb: 2 })],
  groups: [group("9Router", ["9router"])],
});

export const meta: TemplateMeta = {
  tags: ["9router", "ai", "llm", "gateway", "router", "claude code", "codex", "cursor", "openai", "anthropic"],
  website: "https://9router.com",
  repository: "https://github.com/decolua/9router",
  docs: "https://github.com/decolua/9router/blob/master/DOCKER.md",
  author: "getployz",
  primaryKeyword: "9router self hosted",
  secondaryKeywords: [
    "9router docker",
    "self host 9router",
    "ai gateway for claude code",
    "openai compatible router",
    "llm fallback router",
  ],
  title: "Self-host 9Router, the AI gateway for coding tools",
  summary: "Run 9Router on your server: one OpenAI- and Anthropic-compatible endpoint for Claude Code, Codex and Cursor, routed across your providers with fallback.",
  about: "9Router is a gateway that sits between your AI coding tools and your model providers. Claude Code, Codex, Cursor, Cline, OpenClaw and any OpenAI SDK call one endpoint with a 9Router key, and 9Router translates between the OpenAI and Anthropic formats, picks the provider account, and falls back to the next model in a combo when one fails or runs out of quota. It tracks tokens and cost per key and provider, and can trim tool results to save tokens.\n\nYou connect providers in its dashboard: API keys for OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter and 40+ others, any OpenAI- or Anthropic-compatible endpoint (your own Ollama, vLLM or LiteLLM), and sign-ins to subscriptions such as Claude Code or GitHub Copilot.\n\n**Read your providers' terms first.** 9Router is often pitched as a way to pool subscription and free-tier accounts and share them between people or tools. Many providers forbid that: sharing an account, using a subscription outside its own app, or rotating several accounts to get past limits can break their terms and get the accounts suspended. Ployz only runs the software; which accounts you connect, and how you use them, is your responsibility.\n\nThis template runs 9Router with its SQLite database on a volume, so providers, keys, combos and usage survive redeploys.",
  replaces: [
    {
      name: "OpenRouter",
      url: "https://openrouter.ai/pricing",
      price: "a 5.5% fee on credit purchases",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for other apps; 9Router uses about 100 MB of memory. Model calls are billed by your providers.",
  },
  firstSteps: [
    "Open your 9Router address, shown on the service in the dashboard, and sign in with the **Dashboard password** you chose when you installed the template. The sign-in page still says the default password is `123456` and that no password is set, because 9Router only counts a password set in its own settings; ignore that, since `123456` won't work and yours does.",
    "Go to **Providers** and connect one: pick a provider such as OpenAI or Anthropic and add your API key, or choose **Add OpenAI Compatible** for any other endpoint and then **Add API Key** on it. Check that its models are listed under **Available Models**.",
    "Open **Endpoint & Key**. 9Router made a **Default Key** for you; copy it, or choose **Create Key** to give each tool its own.",
    "Point your tool at your 9Router address followed by `/v1` as its base URL, with that key as its API key, and pick a model by the name 9Router lists, which starts with the provider's prefix. **CLI Tools** shows the settings for Claude Code, Codex, Cursor and others.",
  ],
  faqs: [
    {
      q: "Is it allowed to pool my AI subscriptions through 9Router?",
      a: "Often not. Many providers' terms forbid sharing an account, using a subscription outside the provider's own apps, or rotating several accounts to get past rate limits, and they can suspend accounts that do. 9Router makes all of that possible, but whether it's allowed depends on each provider's terms, and you're responsible for the accounts you connect and how you use them. Connecting your own API keys and using them yourself is what every provider's API is for.",
    },
    {
      q: "Is self-hosted 9Router free?",
      a: "Yes. 9Router is open source under the MIT license, so you pay for the server, and your providers bill you for the model calls as usual.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Your coding tools call 9Router's API with 9Router keys, and a sign-in page in front of the address would block them. The dashboard keeps its own password, and every API request from outside the server needs a valid 9Router key, or it gets a 401.",
    },
    {
      q: "How do I change the dashboard password?",
      a: "Change it in 9Router under **Settings** > **Security**. From then on 9Router uses the new one and ignores the password you chose at install, and a forgotten one can only be reset from a shell on the server. To keep the install password as the one that counts, leave it unchanged in 9Router and instead set a new `INITIAL_PASSWORD` on the 9router service's Variables and deploy.",
    },
    {
      q: "Where are my provider keys and settings kept?",
      a: "In 9Router's SQLite database on the 9router-data volume, which also keeps a copy taken before each database upgrade. Providers, keys, combos and usage history survive redeploys. The keys that sign sessions and API keys are generated at install and never change, so existing 9Router keys keep working.",
    },
    {
      q: "Can I use models on my own servers?",
      a: "Yes. Deploy the Ollama or LiteLLM template in the same environment, then in 9Router choose **Add OpenAI Compatible** with that service's private address, port and `/v1` as the base URL, such as `http://ollama.internal:11434/v1`, and add a connection with any key for Ollama or a LiteLLM virtual key. **Check** answers **Invalid** for private addresses, because 9Router won't probe them from a remote browser, so skip it and choose **Create**; requests to the models still work and stay on your servers.",
    },
    {
      q: "Does 9Router send analytics?",
      a: "Its dashboard pages load a Google Analytics tag that reports page views to the 9Router project, and no setting turns it off. It runs in your browser on the dashboard only, so API calls from your tools aren't part of it. To block it, block `googletagmanager.com` and `google-analytics.com` in your browser.",
    },
    {
      q: "What do Tunnel and Tailscale on the Endpoint page do?",
      a: "They publish a 9Router running on a laptop. On Ployz your 9Router already has a public HTTPS address, so you don't need them, and 9Router only lets them start from the machine it runs on.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 93,
    services: {
      "9router": 93,
    },
    diskMb: 2,
  },
  pairsWith: ["nextchat", "openclaw", "ollama", "bolt-diy"],
};
