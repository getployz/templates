import type { TemplateMeta } from "../../src/meta.ts";
import { group, input, inputRef, service, template } from "../../src/helpers.ts";

const version = 1;

const app = service("nextchat", {
  image: "yidadaa/chatgpt-next-web:v2.16.1",
  template: { id: "nextchat", version },
  healthcheck: { path: "/", port: 3000, timeoutSeconds: 120 },
  public: {
    port: 3000,
    login: true,
    appAuthOff: "NextChat has no accounts: its only gate is a shared access code, which the template leaves unset. Without the Ployz login anyone with the address could chat on your API key.",
  },
  env: {
    BASE_URL: inputRef("API_BASE_URL"),
    OPENAI_API_KEY: inputRef("API_KEY"),
    CUSTOM_MODELS: "-all,${{ inputs.MODELS }}",
  },
});

export default template({
  id: "nextchat",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "2.16",
  name: "NextChat",
  description: "A fast, lightweight ChatGPT-style chat for any OpenAI-compatible API, behind your Ployz login and using your own API key.",
  category: "ai",
  icon: "nextchat",
  inputs: [
    input.string("API_BASE_URL", {
      label: "API base URL",
      hint: "The address of an OpenAI-compatible API, without /v1 at the end, such as https://api.openai.com or the address of your 9Router or LiteLLM.",
      required: true,
      default: "https://api.openai.com",
    }),
    input.secret("API_KEY", {
      label: "API key",
      hint: "The key NextChat sends to that API. Everyone who signs in chats on it.",
    }),
    input.string("MODELS", {
      label: "Models",
      hint: "The model names that API takes, each followed by @OpenAI and separated by commas with no spaces, such as gpt-6.1-terra@OpenAI,gpt-6.2-sol@OpenAI. The @OpenAI suffix makes NextChat send every model to the API above, even one it knows from another provider.",
      required: true,
      default: "gpt-6.1-terra@OpenAI",
      pattern: "[^,\\s@]+@OpenAI(,[^,\\s@]+@OpenAI)*",
    }),
  ],
  services: [app],
  groups: [group("NextChat", ["nextchat"])],
});

export const meta: TemplateMeta = {
  tags: ["nextchat", "chatgpt next web", "ai", "chat", "chatgpt", "llm", "openai"],
  website: "https://nextchat.club",
  repository: "https://github.com/ChatGPTNextWeb/NextChat",
  docs: "https://github.com/ChatGPTNextWeb/NextChat#environment-variables",
  author: "getployz",
  primaryKeyword: "nextchat self hosted",
  secondaryKeywords: [
    "chatgpt next web docker",
    "self host nextchat",
    "nextchat docker",
    "self hosted chatgpt ui",
    "openai chat ui",
  ],
  title: "Self-host NextChat (ChatGPT Next Web), a private ChatGPT-style chat",
  summary: "Run NextChat on your server: a fast ChatGPT-style chat for any OpenAI-compatible API, with your API key kept on the server and the Ployz login in front.",
  about: "NextChat, first called ChatGPT Next Web, is a light, fast chat interface in the style of ChatGPT. It streams answers with Markdown, code highlighting and LaTeX, keeps your chats in the browser, and comes with masks: reusable prompts and model settings for tasks such as translation or code review. You can export a chat as Markdown or an image, and share prompts.\n\nThis template runs NextChat with your API key on the server, so people chat without ever seeing it, and points it at any OpenAI-compatible API: OpenAI itself, or a gateway on your own servers such as 9Router or LiteLLM. NextChat has no accounts, so it sits behind your Ployz login and only members of your organization can use your key.\n\nNextChat's development has slowed: its last release, 2.16.1, is from July 2025.",
  replaces: [
    {
      name: "ChatGPT Business",
      url: "https://openai.com/business/pricing/",
      price: "$20 per seat a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 0.5,
    diskGb: 5,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for many other apps; NextChat uses about 60 MB of memory. Model calls are billed by your provider.",
  },
  firstSteps: [
    "Open your NextChat address, shown on the service in the dashboard, and choose **Continue with Ployz**.",
    "NextChat opens on a new chat with the first of your **Models** picked. To switch, choose the robot icon above the message box, which lists the models you entered at install.",
    "Type a message and press Enter. The answer streams in from your API, and the chat is saved in the sidebar. On the very first load the greeting may say **Oops, there's an issue**, because NextChat greets you before it has read the server's settings; send your message anyway.",
    "To start from a ready-made prompt, choose **New Chat** or **Mask** in the sidebar and pick a mask, such as **Prompt Improvement**, or choose **Just Start** for a plain chat. NextChat opens a chat with that prompt and its model settings.",
  ],
  faqs: [
    {
      q: "Is self-hosted NextChat free?",
      a: "Yes. NextChat is open source under the MIT license, so you pay for the server, and your API provider bills you for the model calls as usual.",
    },
    {
      q: "Who can use it?",
      a: "Only members of your Ployz organization. NextChat has no accounts, so its address asks for your Ployz login first, and everyone who signs in chats on the API key you entered at install. NextChat's own access code is left off. Anyone can still enter their own API key in NextChat's settings to chat on it instead.",
    },
    {
      q: "Where are my chats kept?",
      a: "In your browser. NextChat stores chats, masks and settings in the browser's local storage, so another browser or device starts empty, and clearing site data deletes them. The server keeps nothing, so redeploys never touch your chats. To move them, use the export and import buttons under **Local Data** in **Settings**.",
    },
    {
      q: "Can I use it with 9Router, LiteLLM or Ollama?",
      a: "Yes. Set **API base URL** to the gateway's address without `/v1`, **API key** to a key it issued (Ollama issues none, so any text such as `ollama` works), and **Models** to the model names it lists, each followed by `@OpenAI`. For a gateway in the same environment you can use its **Private address** from its service's settings in the dashboard, with `http://` and its port, such as `http://9router.internal:20128`, which keeps the traffic off the internet.",
    },
    {
      q: "How do I change the model list or the API key?",
      a: "Open the nextchat service's Variables. `CUSTOM_MODELS` holds the model list after `-all,`, which hides NextChat's built-in list; keep `@OpenAI` after each name, or NextChat may send a model it knows to another provider, such as Azure or 302.AI. `BASE_URL` and `OPENAI_API_KEY` hold the API address and key. Change them and deploy.",
    },
    {
      q: "Does NextChat send analytics?",
      a: "Yes. NextChat's released image builds a Google Analytics tag into its page, and each visit reports a page view to the NextChat project's Analytics property. No setting turns it off in that release, so if that's a problem, block `googletagmanager.com` and `google-analytics.com` in your browser. Your chats and your API key aren't part of it: the tag sees the page address and title.",
    },
    {
      q: "Is NextChat still maintained?",
      a: "Slowly. Its last release, 2.16.1, is from July 2025, and fixes since then are only in its source. One of them closes a hole that let anyone who could reach NextChat run commands on its server through its MCP feature. The Ployz login keeps everyone outside your organization from reaching it, which is why this template always keeps the Ployz login on.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 57,
    services: {
      nextchat: 57,
    },
  },
  pairsWith: ["9router", "litellm", "ollama"],
};
