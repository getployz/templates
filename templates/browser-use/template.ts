import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const chromiumLibraries = [
  "libatomic1",
  "libnss3",
  "libnspr4",
  "libatk1.0-0",
  "libatk-bridge2.0-0",
  "libcups2",
  "libdrm2",
  "libdbus-1-3",
  "libxkbcommon0",
  "libxcomposite1",
  "libxdamage1",
  "libxfixes3",
  "libxrandr2",
  "libgbm1",
  "libpango-1.0-0",
  "libcairo2",
  "libasound2",
  "fonts-liberation",
  "fonts-noto-color-emoji",
];

const app = service("browser-use", {
  repository: { repository: "browser-use/web-ui", branch: "main" },
  build: { method: "railpack", command: "playwright install chromium" },
  template: { id: "browser-use", version },
  replaceEntrypoint: true,
  startCommand: [
    "bash",
    "-c",
    "Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp & export DISPLAY=:99; exec python webui.py --ip 0.0.0.0 --port 7788",
  ],
  healthcheck: { path: "/", port: 7788, timeoutSeconds: 300 },
  public: {
    port: 7788,
    login: true,
    appAuthOff:
      "Browser Use Web UI has no accounts or login of its own: whoever opens it can run agents with your LLM keys and drive the server's browser.",
  },
  env: {
    RAILPACK_PYTHON_VERSION: "3.11",
    RAILPACK_BUILD_APT_PACKAGES: "libatomic1",
    RAILPACK_DEPLOY_APT_PACKAGES: ["xvfb", "xauth", ...chromiumLibraries].join(" "),
    PLAYWRIGHT_BROWSERS_PATH: "/app/.ms-playwright",
    ANONYMIZED_TELEMETRY: "false",
    GRADIO_ANALYTICS_ENABLED: "False",
    DEFAULT_LLM: inputRef("DEFAULT_LLM"),
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
    ANTHROPIC_API_KEY: inputRef("ANTHROPIC_API_KEY"),
    GOOGLE_API_KEY: inputRef("GOOGLE_API_KEY"),
    OLLAMA_ENDPOINT: inputRef("OLLAMA_ENDPOINT"),
  },
});

export default template({
  id: "browser-use",
  version,
  requires: ["repository", "login", "healthcheck_port"],
  appVersion: "3.0",
  name: "Browser Use Web UI",
  description: "A web UI for Browser Use: give an AI agent a task in plain words and watch it drive a real Chromium on your server, behind the Ployz login.",
  category: "ai",
  icon: "browser-use",
  inputs: [
    input.select("DEFAULT_LLM", {
      label: "LLM provider",
      hint: "The provider the agent starts on. You can switch it, and type any model name, under Agent Settings.",
      options: ["openai", "anthropic", "google", "deepseek", "mistral", "ollama"],
      default: "openai",
      required: true,
    }),
    input.secret("OPENAI_API_KEY", { label: "OpenAI API key", hint: "Optional.", required: false }),
    input.secret("ANTHROPIC_API_KEY", { label: "Anthropic API key", hint: "Optional.", required: false }),
    input.secret("GOOGLE_API_KEY", { label: "Google Gemini API key", hint: "Optional.", required: false }),
    input.string("OLLAMA_ENDPOINT", {
      label: "Ollama address",
      hint: "Optional. For the Ollama template on your servers, set it after install to ${{ ollama.OLLAMA_BASE_URL }}.",
      pattern: "https?://.+",
    }),
  ],
  services: [app],
  groups: [group("Browser Use", ["browser-use"])],
});

export const meta: TemplateMeta = {
  tags: ["browser use", "browser-use", "ai agent", "browser automation", "web agent", "llm", "playwright", "chromium", "ollama"],
  website: "https://browser-use.com",
  repository: "https://github.com/browser-use/web-ui",
  docs: "https://github.com/browser-use/web-ui#readme",
  author: "getployz",
  primaryKeyword: "browser use web ui self hosted",
  secondaryKeywords: [
    "self host browser use",
    "browser use docker",
    "browser use web ui",
    "browser-use webui",
    "ai browser agent self hosted",
    "open source browser agent",
  ],
  title: "Self-host Browser Use Web UI: an AI agent that drives a real browser",
  summary: "Run Browser Use Web UI on your own server: type a task, and an AI agent with your LLM key opens Chromium, clicks, types and reports back, behind the Ployz login.",
  about:
    "Browser Use Web UI is a browser page for the open-source Browser Use agent. You describe a task in plain words, such as finding a price, filling in a form or collecting links, and the agent opens a real Chromium, reads the page, clicks and types until it's done, then gives you the answer. Each step shows what the agent saw and why it acted, and a Deep Research tab runs longer research across many pages. It works with OpenAI, Anthropic, Google Gemini, DeepSeek, Mistral and other providers, or with a model you run yourself on Ollama.\n\nThis template builds the official browser-use/web-ui repository on your server and runs it with Chromium on a virtual display, behind the Ployz login, so only your team can run agents with your keys. It's the free alternative to paying per task on Browser Use Cloud: you pay for the server and your model provider.",
  replaces: [
    {
      name: "Browser Use Cloud agents",
      url: "https://browser-use.com/pricing",
      price: "about $0.03 to $0.05 a typical task, plus $0.06 a browser hour",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Your LLM provider bills you for the model separately; a model on Ollama needs a much bigger server.",
  },
  firstSteps: [
    "The first deploy builds Browser Use from its repository on your server, which takes about ten minutes. Once it's Online, open the address shown on the browser-use service in the dashboard and choose **Continue with Ployz**.",
    "Under **Agent Settings**, check **LLM Provider** and pick a model in **LLM Model Name**, or type one your provider offers. Paste an API key there if you didn't add one at install. Turn **Use Vision** off for a model that can't read images.",
    "Open **Run Agent**, type a task such as `Go to https://example.com and tell me the main heading`, and click **Submit Task**. Each step appears under **Task Outputs** with a screenshot, and the answer comes last.",
  ],
  faqs: [
    {
      q: "Is self-hosted Browser Use free?",
      a: "Yes. Browser Use and its Web UI are open source under the MIT license, so you pay only for your server and for the model calls your LLM provider bills you for. A model on Ollama costs nothing per call but needs a server with a lot of memory, or a GPU, to be quick.",
    },
    {
      q: "Who can use it?",
      a: "Only people who sign in with the Ployz login, as members of your Ployz organization. The Web UI has no accounts of its own, so the Ployz login is what keeps strangers from running agents with your API keys. Everyone who signs in shares the same keys and settings, so give access only to people you trust with them.",
    },
    {
      q: "Which models work?",
      a: "Any chat model from the providers listed under **LLM Provider**: OpenAI, Anthropic, Google, DeepSeek, Mistral, Azure OpenAI, Ollama and others. The list of model names is a starting point; type any current model your provider offers. Bigger models finish tasks more reliably. Turn **Use Vision** on only for a model that reads images, so it can see screenshots of the page.",
    },
    {
      q: "How do I add or change an API key?",
      a: "Set `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `DEEPSEEK_API_KEY` or `MISTRAL_API_KEY` on the browser-use service in the dashboard, Sealed, and deploy. A key typed into **Agent Settings** works for that browser tab only, until you reload it.",
    },
    {
      q: "Can I use Ollama on my own servers?",
      a: "Yes. Deploy the Ollama template, set `OLLAMA_ENDPOINT` on the browser-use service to `${{ ollama.OLLAMA_BASE_URL }}`, deploy, then pick `ollama` under **LLM Provider** and a model you pulled, such as `qwen2.5:7b`. Turn **Use Vision** off for text-only models. On a server without a GPU, each step can take minutes.",
    },
    {
      q: "Can I watch the browser while it works?",
      a: "Each step under **Task Outputs** shows a screenshot of the page the agent saw. For a live view, turn on **Headless Mode** under **Browser Settings**: the Run Agent tab then streams the browser as the agent works.",
    },
    {
      q: "Does it keep my settings and history?",
      a: "No. The service keeps nothing on disk across deploys: browser profiles, agent histories, recordings and settings saved with **Save UI Settings** live in the container and are gone after a redeploy. Keep a saved settings file on your own computer and load it again under **Load & Save Config**. Keys you set as variables stay.",
    },
    {
      q: "Why does it build from the repository instead of pulling an image?",
      a: "The Browser Use Web UI project doesn't publish a public image, and its Dockerfile no longer builds as-is. The template builds the repository with Railpack instead, adding Chromium and a virtual display, so each deploy builds the latest `main` on your server. The Web UI is quiet upstream: its author now works on VibeSurf, and it runs browser-use 0.1, not the 1.0 library.",
    },
  ],
  pairsWith: ["ollama", "litellm", "open-webui", "browserless"],
  license: "MIT",
  verified: "2026-12-18",
};
