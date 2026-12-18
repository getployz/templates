import type { TemplateMeta } from "../../src/meta.ts";
import { group, postgres, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "presenton" });

const app = service("presenton", {
  image: "ghcr.io/presenton/presenton:v0.9.13-beta",
  template: { id: "presenton", version },
  healthcheck: { path: "/api/v1/auth/status", port: 80, timeoutSeconds: 180 },
  public: { port: 80 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    PRESENTON_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DISABLE_ANONYMOUS_TRACKING: "true",
  },
});

export default template({
  id: "presenton",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.9",
  name: "Presenton",
  description: "An open-source AI presentation generator: turn a prompt or a document into an editable slide deck and export it as PowerPoint or PDF, with your own model provider.",
  category: "ai",
  icon: "presenton",
  services: [app, db.service],
  volumes: [volume("presenton-data", [{ service: "presenton", path: "/app_data" }]), ...db.volumes],
  groups: [group("Presenton", ["presenton", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["presenton", "ai", "presentations", "slides", "powerpoint", "pptx", "gamma alternative", "llm"],
  website: "https://presenton.ai",
  repository: "https://github.com/presenton/presenton",
  docs: "https://docs.presenton.ai",
  author: "getployz",
  primaryKeyword: "presenton self hosted",
  secondaryKeywords: [
    "presenton docker",
    "open source gamma alternative",
    "self hosted ai presentation generator",
    "ai slides generator open source",
    "ai pptx generator",
  ],
  title: "Self-host Presenton, the open-source AI presentation generator",
  summary: "Run Presenton on your server: turn a prompt or a document into an editable slide deck with your own AI provider, and export it as PowerPoint or PDF.",
  about: "Presenton is an open-source alternative to Gamma and Beautiful.ai. You give it a prompt, or upload a PDF, Word file or slides, and it drafts an outline you can edit, then builds a deck from one of its designs, with charts, tables, icons and, if you like, images. You edit the slides in its editor, by hand or by asking its AI, and export them as PowerPoint (PPTX) or PDF. You can also turn your own PowerPoint into a reusable template, and call it from your apps through its REST API or MCP server.\n\nIt works with OpenAI, Anthropic, Google, Azure, Bedrock, OpenRouter, DeepSeek and other providers, or with your own models through Ollama, LiteLLM, LM Studio or any OpenAI-compatible API, which you pick in its setup after deploying. This template runs Presenton with PostgreSQL for accounts and presentations and a volume for uploads, exports and its settings. Presenton keeps its own accounts: the first person to open it creates the admin login.",
  replaces: [
    {
      name: "Gamma Plus",
      url: "https://gamma.app/pricing",
      price: "$10 a month, billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Presenton runs a headless Chromium to export decks, which needs memory while it works. Model and image calls are billed by your provider.",
  },
  firstSteps: [
    "Open your Presenton address, shown on the presenton service in the dashboard. Presenton opens on **Create your admin login**: choose a username and a password of at least 8 characters, then sign in with them.",
    "Set up a text provider: under **AI Providers**, pick your provider, such as OpenAI, Anthropic or **Custom** for any OpenAI-compatible API, enter its key (and URL for Custom), choose **Validate & Load Models** and pick a model. Then choose an image provider, or **Disable image generation & Continue**, and the same for web search.",
    "Choose **My First Presentation**, describe the deck you want, such as \"a 5-slide pitch for a community garden\", and choose **Generate presentation**. Pick a design, check the outline it drafts, then choose **Continue** to build the slides.",
    "Edit the slides by hand or with the **AI** panel, then choose **Export** for a PowerPoint or PDF file.",
  ],
  faqs: [
    {
      q: "Is self-hosted Presenton free?",
      a: "Yes. Presenton is open source under the Apache 2.0 license, so you pay for the server, and your AI provider bills you for the model and image calls as usual.",
    },
    {
      q: "Who can sign in?",
      a: "Presenton keeps its own accounts. The first person to open the address creates the admin login, so open it right after deploying. The admin adds more people in **Admin → Users**; each gets a private workspace, and only the admin sees or changes the provider keys.",
    },
    {
      q: "Which AI providers can I use?",
      a: "OpenAI, Anthropic, Google, Vertex AI, Azure OpenAI, Amazon Bedrock, OpenRouter, DeepSeek, Cerebras, Fireworks, Together AI and LiteLLM, plus **Custom** for any OpenAI-compatible API. For a gateway or model server in the same environment, such as 9Router, LiteLLM or Ollama, use its **Private address** from its service's settings in the dashboard, with `http://`, its port and `/v1`, such as `http://litellm.internal:4000/v1`. You can change the provider later in **Settings**. The model needs to follow JSON formats well; small local models often produce broken outlines.",
    },
    {
      q: "Does Sign in with ChatGPT work?",
      a: "No. That option finishes its sign-in on port 1455 of the computer running Presenton, which only works when Presenton runs on your own computer. Use an OpenAI API key under **AI Providers** instead.",
    },
    {
      q: "Where are my presentations and settings kept?",
      a: "Accounts, presentations and slides are in the PostgreSQL service. Uploads, exported files, custom templates, fonts and Presenton's settings file, which holds the provider keys you entered and the key that signs sign-in sessions, are on the presenton-data volume. Both survive redeploys; back up both.",
    },
    {
      q: "Does Presenton send analytics?",
      a: "Not from this template. Presenton's anonymous usage tracking is turned off with `DISABLE_ANONYMOUS_TRACKING=true`. Its Community gallery of shared designs still loads from Presenton's servers; set `PRESENTON_COMMUNITY_ENABLED` to `false` on the presenton service's Variables and deploy to hide it.",
    },
    {
      q: "Is Presenton stable?",
      a: "Presenton publishes only beta releases, about one a month, and this template runs 0.9.13-beta. It works well for making decks, but expect changes between releases; the template moves to a newer one after it's tested.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1581,
    services: {
      presenton: 1526,
      postgres: 55,
    },
    diskMb: 75,
  },
  license: "Apache-2.0",
  pairsWith: ["litellm", "9router", "ollama"],
};
