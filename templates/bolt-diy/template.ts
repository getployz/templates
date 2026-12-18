import type { TemplateMeta } from "../../src/meta.ts";
import { group, input, inputRef, service, template } from "../../src/helpers.ts";

const version = 1;

const app = service("bolt-diy", {
  image: "ghcr.io/stackblitz-labs/bolt.diy:v1.0.3",
  template: { id: "bolt-diy", version },
  startCommand: [
    "sh",
    "-c",
    "sed -i 's/^\\(\\s*\\)\\.\\.\\.normalized,$/\\1...normalized, provider: normalized.provider, modelId: normalized.modelId, supportedUrls: normalized.supportedUrls,/' /app/build/server/assets/server-build-*.js && node -e 'require(\"fs\").writeFileSync(\"/tmp/root-cas.pem\", require(\"tls\").rootCertificates.join(\"\\n\"))' && NODE_EXTRA_CA_CERTS=/tmp/root-cas.pem exec pnpm run dockerstart",
  ],
  healthcheck: { path: "/api/health", port: 5173, timeoutSeconds: 120 },
  public: {
    port: 5173,
    login: true,
    appAuthOff: "bolt.diy has no accounts or password of its own. Without the Ployz login anyone with the address could build apps on the API keys entered at install.",
  },
  env: {
    CLOUDFLARE_INCLUDE_PROCESS_ENV: "true",
    __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    OPENAI_LIKE_API_BASE_URL: inputRef("OPENAI_LIKE_API_BASE_URL"),
    OPENAI_LIKE_API_KEY: inputRef("OPENAI_LIKE_API_KEY"),
    ANTHROPIC_API_KEY: inputRef("ANTHROPIC_API_KEY"),
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
    OPEN_ROUTER_API_KEY: inputRef("OPEN_ROUTER_API_KEY"),
  },
});

export default template({
  id: "bolt-diy",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.0",
  name: "bolt.diy",
  description: "Build full-stack web apps by chatting with an AI that writes, runs and previews the code in your browser, with any model provider, behind your Ployz login.",
  category: "ai",
  icon: "bolt-diy",
  inputs: [
    input.secret("ANTHROPIC_API_KEY", {
      label: "Anthropic API key",
      hint: "Optional. Lets everyone who signs in use Claude models on this key. Leave any key empty to have each person enter their own in bolt.diy instead.",
      required: false,
    }),
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Optional. Lets everyone who signs in use OpenAI models on this key.",
      required: false,
    }),
    input.secret("OPEN_ROUTER_API_KEY", {
      label: "OpenRouter API key",
      hint: "Optional. Lets everyone who signs in use the models OpenRouter offers on this key.",
      required: false,
    }),
    input.string("OPENAI_LIKE_API_BASE_URL", {
      label: "OpenAI-compatible API URL",
      hint: "Optional. The address of any OpenAI-compatible API, ending in /v1, such as your 9Router, LiteLLM or LocalAI. It needs the key below as well.",
      pattern: "https?://\\S+",
    }),
    input.secret("OPENAI_LIKE_API_KEY", {
      label: "OpenAI-compatible API key",
      hint: "Optional. The key for the API above. bolt.diy lists that API's models under OpenAILike.",
      required: false,
    }),
  ],
  services: [app],
  groups: [group("bolt.diy", ["bolt-diy"])],
});

export const meta: TemplateMeta = {
  tags: ["bolt.diy", "bolt", "bolt.new", "ai", "app builder", "vibe coding", "code generation", "llm", "webcontainers"],
  website: "https://stackblitz-labs.github.io/bolt.diy/",
  repository: "https://github.com/stackblitz-labs/bolt.diy",
  docs: "https://stackblitz-labs.github.io/bolt.diy/",
  author: "getployz",
  primaryKeyword: "bolt.diy self hosted",
  secondaryKeywords: [
    "bolt.diy docker",
    "self host bolt.new",
    "bolt.new alternative",
    "open source ai app builder",
    "bolt diy ollama",
  ],
  title: "Self-host bolt.diy, the open-source bolt.new, on your own server",
  summary: "Run bolt.diy on your server: describe a web app in a chat, and an AI writes and runs it with a live preview in your browser, on the model provider you choose.",
  about: "bolt.diy is the open-source version of StackBlitz's bolt.new. You describe a web app in a chat, and the AI writes its files, installs its npm packages and starts it in a WebContainer, a Node.js environment that runs inside your browser tab. You see the code in an editor, a terminal and a live preview side by side, then keep asking for changes, edit by hand, download the project as a zip, push it to GitHub, or deploy it to Netlify or Vercel.\n\nIt works with about twenty model providers, including Anthropic, OpenAI, Google, OpenRouter, Mistral, DeepSeek, Groq and xAI, and with your own models through Ollama, LM Studio or any OpenAI-compatible API. This template runs bolt.diy behind your Ployz login, because it has no accounts of its own, and can take shared API keys at install so people in your organization don't each need one.",
  replaces: [
    {
      name: "bolt.new Pro",
      url: "https://bolt.new/pricing",
      price: "from $25 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. bolt.diy's server only relays chats to your model provider; the apps it builds run in each person's browser. Model calls are billed by your provider.",
  },
  firstSteps: [
    "Open your bolt.diy address, shown on the bolt-diy service in the dashboard, and choose **Continue with Ployz**.",
    "Pick a provider and a model in the two menus above the prompt box. A provider whose key you entered at install is ready to use (an OpenAI-compatible API shows as **OpenAILike**); for any other, choose **Edit API Key** next to the menus and paste your own key, which bolt.diy keeps in your browser only.",
    "Describe an app, such as \"a to-do list with dark mode\", and send it. bolt.diy starts from a matching starter project, and the AI writes the files, installs the packages and starts the app; the code, a terminal and the live **Preview** open on the right. With **Ask For All** under the prompt box, it asks you to **Accept** each file change and command first.",
    "Keep chatting to change the app, or edit a file by hand. To keep your work, choose **Export → Download Code** for a zip, or **Deploy** in the top bar to push it to GitHub or deploy it to Netlify or Vercel once you connect that account in bolt.diy's settings.",
  ],
  faqs: [
    {
      q: "Is self-hosted bolt.diy free?",
      a: "Yes. bolt.diy is open source under the MIT license, so you pay for the server, and your model provider bills you for the calls as usual. It runs the apps it builds in StackBlitz's WebContainers, which are free for personal and open-source use; StackBlitz asks companies using them commercially in production to buy a license.",
    },
    {
      q: "Who can use it, and on whose API key?",
      a: "Only members of your Ployz organization. bolt.diy has no accounts, so its address asks for your Ployz login first. A key entered at install is shared: everyone who signs in can use it. They never see the Anthropic, OpenAI or OpenRouter key, but anyone signed in can point OpenAILike at their own address and read the OpenAI-compatible key, so only enter one you'd hand to your team. Anyone can also paste their own key in bolt.diy, which stays in their browser and is used instead of the shared one.",
    },
    {
      q: "Where are my projects and chats kept?",
      a: "In your browser. bolt.diy stores chats and their files in the browser's IndexedDB, and runs each app in a WebContainer inside the tab, so another browser or device starts empty and clearing site data deletes them. The server keeps nothing, so redeploys never touch your work. To keep a project, choose **Export → Download Code** for a zip or **Deploy → Deploy to GitHub**, and **Export → Export Chat** saves the chat itself.",
    },
    {
      q: "Can I use Ollama, 9Router, LiteLLM or LocalAI?",
      a: "Yes. Set **OpenAI-compatible API URL** to the API's address ending in `/v1` and **OpenAI-compatible API key** to a key it issued; bolt.diy then lists that API's models under **OpenAILike**. For an API in the same environment you can use its **Private address** from its service's settings in the dashboard, with `http://` and its port, such as `http://9router.internal:20128/v1`. Small local models often don't follow bolt.diy's long instructions well, so a capable model gives much better apps.",
    },
    {
      q: "How do I add or change a shared key later?",
      a: "Open the bolt-diy service's Variables in the dashboard. `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `OPEN_ROUTER_API_KEY`, `OPENAI_LIKE_API_BASE_URL` and `OPENAI_LIKE_API_KEY` hold what you entered at install. You can add other providers' keys under the names bolt.diy reads, such as `GOOGLE_GENERATIVE_AI_API_KEY`, `DEEPSEEK_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY` or `XAI_API_KEY`; mark each one **Sealed**, then deploy.",
    },
    {
      q: "Which browser does it need?",
      a: "A recent Chrome, Edge or another Chromium browser works best. WebContainers also run in Firefox and Safari, with some limits, and the preview needs third-party cookies for StackBlitz's domains. The apps run on your computer's CPU and memory, not the server's.",
    },
    {
      q: "Does bolt.diy send anything to StackBlitz?",
      a: "Your browser loads the WebContainer runtime from StackBlitz's servers, and the npm packages each app installs come from the npm registry. Your chats and code go only to the model provider you pick and stay in your browser otherwise.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 636,
    services: {
      "bolt-diy": 636,
    },
    diskMb: 0,
  },
  license: "MIT",
  pairsWith: ["9router", "litellm", "ollama"],
};
