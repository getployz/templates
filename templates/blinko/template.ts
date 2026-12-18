import { group, hex, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "1.8.9";

const db = postgres("postgres", { database: "blinko" });

const app = service("blinko", {
  image: `blinkospace/blinko:${VERSION}`,
  template: { id: "blinko", version },
  healthcheck: { path: "/health", port: 1111, timeoutSeconds: 180 },
  public: { port: 1111 },
  env: {
    NODE_ENV: "production",
    DATABASE_URL: db.env.DATABASE_URL,
    NEXTAUTH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    NEXT_PUBLIC_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    JWT_SECRET: hex(32),
  },
});

export default template({
  id: "blinko",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Blinko",
  description: "An AI-powered note-taking app for quick ideas, in Markdown, with search and chat over your notes through any OpenAI-compatible model, on PostgreSQL.",
  category: "productivity",
  icon: "blinko",
  services: [app, db.service],
  volumes: [volume("blinko-data", [{ service: "blinko", path: "/app/.blinko" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("Blinko", ["blinko", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["blinko", "notes", "note taking", "ai", "rag", "markdown", "second brain", "postgres"],
  website: "https://blinko.space",
  repository: "https://github.com/blinkospace/blinko",
  docs: "https://docs.blinko.space/en/introduction",
  author: "getployz",
  primaryKeyword: "blinko self hosted",
  secondaryKeywords: [
    "blinko docker",
    "self host blinko",
    "ai note taking app self hosted",
    "self hosted notes with ai",
    "memos alternative",
  ],
  title: "Self-host Blinko, an AI note-taking app",
  summary: "Run Blinko with PostgreSQL on a server you rent: capture quick notes in Markdown, tag them, attach files and ask an AI about everything you've written.",
  about:
    "Blinko is a place for quick thoughts. You type into one box at the top, in Markdown, and each note lands as a card you can tag, pin, archive, turn into a to-do or share with a public link. Longer notes live beside the quick ones, and there are desktop apps for macOS, Windows and Linux and an Android app that sign in to your server.\n\nThe AI side is what sets it apart. Connect any model provider, such as OpenAI, Anthropic, Ollama or anything OpenAI-compatible, and Blinko embeds your notes so you can ask questions about them in plain language, get AI tags and summaries, and expand or polish what you write. This template runs Blinko on PostgreSQL, with uploads, the embeddings index and plugins on a volume.",
  replaces: [
    {
      name: "Evernote Personal",
      url: "https://evernote.com/compare-plans",
      price: "$14.99 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Blinko and PostgreSQL use about 180 MB of memory at rest, so it fits beside other apps. AI features need a model provider, which bills separately unless you run your own with Ollama.",
  },
  firstSteps: [
    "Open your Blinko address, shown on the blinko service in the dashboard, once the deploy finishes. Blinko opens on its sign-in page.",
    "Choose **Sign Up**, pick a username and password and choose **Sign Up**, then sign in. The first account becomes the admin, and sign-up closes after it, so do this right after the deploy.",
    "Type your first note in the box at the top, in Markdown, add a `#tag`, attach a file with the upload button and send it.",
    "For AI, open **Settings** → **AI**, choose **Add Provider**, pick yours (or **Customized supplier** for any OpenAI-compatible API) with its key, then **Add model** for a chat model and an embedding model. Pick them under **Default Models Configuration**, and ask about your notes under **AI**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Blinko free?",
      a: "Yes. Blinko is open source under the GPLv3, with no paid edition and no limit on notes, attachments or users, so you pay only for the server. AI features call the model provider you connect, which bills you separately, or run free on your own models through Ollama.",
    },
    {
      q: "Who can sign up to my Blinko?",
      a: "Only the first person to open it. The first account becomes the admin, and after that the sign-up page is gone until the admin turns on **Allow Registration** under **Settings** → **Basic Information**. The admin can also add people directly under **Settings** → **User List** → **Create User**. Blinko keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Which AI providers does Blinko work with?",
      a: "OpenAI, Anthropic, Azure OpenAI, Google, Ollama, OpenRouter, DeepSeek and more, plus **Customized supplier** for any OpenAI-compatible API such as a LiteLLM gateway. Add the provider and its models under **Settings** → **AI**, mark each model's abilities (chat, tools, embedding and so on), then pick the defaults. To ask questions about your notes, set an embedding model too and choose **Force Rebuild** to index the notes you already have.",
    },
    {
      q: "Can I use a model running on my own Server?",
      a: "Yes. Deploy Ollama in the same project, then add an **Ollama** provider in Blinko with the Ollama service's private address, such as `http://ollama:11434`. Pull a chat model and an embedding model such as `nomic-embed-text` in Ollama first.",
    },
    {
      q: "Where are my notes and files stored?",
      a: "Notes, tags, users and settings, including your AI provider keys, are in the PostgreSQL service. Uploaded files, the embeddings index and plugins are on the `blinko-data` volume. Blinko can also keep files in S3: set an **Object Storage** bucket under **Settings** → **Storage**.",
    },
    {
      q: "I forgot my Blinko password. How do I get back in?",
      a: "Blinko sends no email, so there's no reset link. The admin can set a new password for any other account under **Settings** → **User List**, but nobody can do that for the admin, the only account with admin rights. Keep the admin password in a password manager.",
    },
    {
      q: "Does Blinko have an API or MCP server?",
      a: "Yes to both. **Settings** → **Basic Information** shows your access token for the REST API, documented at `/api-doc` on your address. **Settings** → **AI** → **MCP Integration** gives the address and token to connect an MCP client such as Claude Desktop, so an AI assistant can read and write your notes.",
    },
    {
      q: "How do I back up Blinko?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `blinko-data` and `blinko-postgres-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together, since notes in the database point at files on the volume. **Settings** → **Export** in Blinko also exports your notes.",
    },
  ],
  pairsWith: ["memos", "karakeep", "trilium", "ollama", "localai", "litellm"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 181,
    services: {
      blinko: 119,
      postgres: 62,
    },
    diskMb: 19,
  },
};
