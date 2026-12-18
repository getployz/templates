import type { TemplateMeta } from "../../src/meta.ts";
import { group, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const app = service("sillytavern", {
  image: "ghcr.io/sillytavern/sillytavern:1.19.1",
  template: { id: "sillytavern", version },
  healthcheck: { path: "/version", port: 8000, timeoutSeconds: 120 },
  public: {
    port: 8000,
    login: true,
    appAuthOff:
      "SillyTavern runs in its single-user mode: the template turns off its IP whitelist (`SILLYTAVERN_WHITELISTMODE=false`) and leaves its user accounts and basic auth off, which it allows only with `SILLYTAVERN_SECURITYOVERRIDE=true`, so the Ployz login is what keeps your chats and API keys yours.",
  },
  env: {
    SILLYTAVERN_WHITELISTMODE: "false",
    SILLYTAVERN_SECURITYOVERRIDE: "true",
    SILLYTAVERN_BROWSERLAUNCH_ENABLED: "false",
  },
});

export default template({
  id: "sillytavern",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.19",
  name: "SillyTavern",
  description: "The power-user chat and roleplay front end for LLMs, with characters, lorebooks and 20+ API providers, behind your Ployz login.",
  category: "ai",
  icon: "sillytavern",
  services: [app],
  volumes: [volume("sillytavern-data", [{ service: "sillytavern", path: "/home/node/app/data" }], { sizeGb: 5 })],
  groups: [group("SillyTavern", ["sillytavern"])],
});

export const meta: TemplateMeta = {
  tags: ["sillytavern", "roleplay", "ai chat", "character ai", "llm", "chat ui", "ai"],
  website: "https://sillytavern.app",
  repository: "https://github.com/SillyTavern/SillyTavern",
  docs: "https://docs.sillytavern.app",
  author: "getployz",
  primaryKeyword: "sillytavern self hosted",
  secondaryKeywords: [
    "sillytavern docker",
    "sillytavern server",
    "host sillytavern online",
    "sillytavern remote access",
    "self hosted character ai",
  ],
  title: "Self-host SillyTavern on your own server",
  summary: "Run SillyTavern, the chat and roleplay app for LLMs, on your own server and open it from any device, behind your Ployz login. Your chats stay yours.",
  about:
    "SillyTavern is a chat front end for large language models, built for people who want control over every part of the prompt: characters, personas, lorebooks (World Info), group chats, prompt presets, and extensions for images, speech and memory. It connects to more than 20 APIs, including OpenAI, Anthropic, Google, OpenRouter, Mistral and DeepSeek, and to models on your own servers through any OpenAI-compatible API, such as LocalAI, Ollama or LiteLLM.\n\nSillyTavern is made to run on your own computer. Hosting it on a server lets you open the same characters and chats from your phone, tablet and laptop. Out of the box it refuses visitors that aren't on the same machine, so this template turns its own access checks off and puts the Ployz login in front of it instead: only members of your Ployz organization get in. Characters, chats, settings and the API keys you save live on a volume.\n\nSillyTavern only sends your messages to the model you pick, so it needs no GPU. Pair it with the LocalAI template to run open models on your own server too.",
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. SillyTavern itself idles at about 120 MB; the model API you connect bills you separately, or runs on your server with LocalAI.",
  },
  firstSteps: [
    "Open your SillyTavern address, shown on the sillytavern service in the dashboard, and choose **Continue with Ployz**. SillyTavern has no sign-in of its own.",
    "SillyTavern welcomes you and asks for a **Persona Name**, the name the characters call you. Type it and choose **Save**.",
    "Click the plug icon (**API Connections**) at the top. Set **API** to **Chat Completion**, pick your provider under **Chat Completion Source**, paste its API key, choose **Connect**, and tick **Auto-connect to Last Server** so it reconnects whenever you open it. For models on your own server, pick **Custom (OpenAI-compatible)** and enter the server's address, such as `http://<localai private address>:8080/v1`, with a LocalAI API key.",
    "Click the character card icon at the top right, pick **Seraphina** (the sample character) or import one, and send your first message.",
  ],
  faqs: [
    {
      q: "Is self-hosted SillyTavern free?",
      a: "Yes. SillyTavern is open source under the AGPL-3.0, so you pay only for the server. The model you connect is billed as usual: OpenAI, Anthropic, OpenRouter and the other APIs charge per token, while models on your own server with the LocalAI template cost nothing per message.",
    },
    {
      q: "Who can open my SillyTavern?",
      a: "Only members of your Ployz organization. SillyTavern's own access checks are built for one computer at home, so the template turns them off and puts the Ployz login in front of every path instead. Everyone who gets in shares the same SillyTavern user, with the same characters, chats and saved API keys. Any service on your servers can reach SillyTavern's private address without the login, so run only services you trust there.",
    },
    {
      q: "How do I use models on my own server?",
      a: "Deploy the LocalAI template in the same project, install a model from its **Models** page, and create an API key under your account's **API keys**. In SillyTavern's **API Connections**, choose **Chat Completion**, then **Custom (OpenAI-compatible)**, enter `http://<localai private address>:8080/v1` (the private address is under **Networking** on the localai service in the dashboard) and the key, and choose **Connect**. Small models such as Gemma refuse two of your messages in a row, so set **Prompt Post-Processing** to **Strict** there. Your messages then never leave your servers. Ollama and LiteLLM work the same way.",
    },
    {
      q: "Where are my characters, chats and API keys kept?",
      a: "On the sillytavern-data volume, in SillyTavern's `default-user` folder: characters, chats, group chats, personas, lorebooks, presets, backgrounds and the extensions you install for yourself. API keys you save in **API Connections** are stored there too, in `secrets.json`. All of it survives redeploys. To take a copy, open **User Settings** (the person-and-gear icon at the top), then **Account**, and choose **Download Backup** for a zip of your data.",
    },
    {
      q: "Can several people each have their own SillyTavern?",
      a: "Not with this template: everyone in your Ployz organization shares one SillyTavern user. SillyTavern's own multi-user accounts need a password for each user and an admin to manage them, which this template doesn't turn on. For separate spaces, deploy the template once per person, each in its own project.",
    },
    {
      q: "How do I update SillyTavern?",
      a: "Ployz runs the SillyTavern release named in the template. A new template version moves it to a newer release, and your data on the volume carries over. Extensions you installed from SillyTavern's own **Extensions** menu update themselves on start.",
    },
  ],
  pairsWith: ["localai", "ollama", "litellm", "kokoro-fastapi"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 118,
    services: {
      sillytavern: 118,
    },
    diskMb: 17,
  },
};
