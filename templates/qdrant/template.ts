import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["qdrant", "vector database", "embeddings", "rag", "semantic search", "ai"],
  website: "https://qdrant.tech",
  repository: "https://github.com/qdrant/qdrant",
  docs: "https://qdrant.tech/documentation/",
  author: "getployz",
  primaryKeyword: "qdrant self hosted",
  secondaryKeywords: [
    "self host qdrant",
    "qdrant docker",
    "qdrant hosting",
    "vector database self hosted",
    "pinecone alternative",
  ],
  title: "Self-host Qdrant: a vector database for RAG and semantic search",
  summary: "Run Qdrant, the open-source vector database, on a server you rent. Store embeddings for RAG and semantic search behind an API key, with no per-vector bill.",
  about: "Qdrant is a vector database written in Rust. You store embeddings with a JSON payload in collections, then search them by similarity with filters on the payload. It backs retrieval-augmented generation (RAG), semantic search and recommendations, and has clients for Python, TypeScript, Go, Rust and more, plus a web dashboard.\n\nHosting it yourself suits you when a hosted vector database bills a monthly minimum or by the vector, and your app already runs on a server. This template runs Qdrant with an API key you choose at install and keeps its collections and snapshots on a volume. Apps in the same project connect over the private network, and its https address serves the REST API and the dashboard to anyone holding the key.",
  replaces: [
    {
      name: "Pinecone Standard",
      url: "https://www.pinecone.io/pricing/",
      price: "From $50 a month minimum usage",
    },
    {
      name: "Qdrant Cloud Standard",
      url: "https://qdrant.tech/pricing/",
      price: "Usage-based, billed hourly by vCPU, memory and disk",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Qdrant keeps its vector indexes in memory by default, so plan about 1.5 GB of memory per million 384-dimension vectors.",
  },
  firstSteps: [
    "Your Qdrant address is on the qdrant service in the dashboard. Qdrant has no sign-in page: every request except the health checks needs the API key you chose at install.",
    "Open your address with `/dashboard` at the end, and paste your API key when the dashboard asks for it.",
    "Create your first collection: in the dashboard's Console, run `PUT collections/docs` with `{\"vectors\": {\"size\": 4, \"distance\": \"Cosine\"}}`, then upsert a few points and search them with `POST collections/docs/points/query`.",
    "In the app that stores embeddings, add the variables `QDRANT_URL` with `${{ qdrant.QDRANT_URL }}` and `QDRANT_API_KEY` with `${{ qdrant.QDRANT_API_KEY }}`, then deploy it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Qdrant free?",
      a: "Yes. Qdrant is open source under the Apache 2.0 license, with no limit on collections or vectors, so you pay only for the server.",
    },
    {
      q: "Who can reach my Qdrant?",
      a: "Anyone can reach its address, but reading or changing data takes the API key, sent as the `api-key` header or as a bearer token. Only `/`, which shows the version, the health endpoints `/healthz`, `/livez` and `/readyz`, and the dashboard's own page load answer without it. You choose the key at install. It's sealed, and only services in your project read it.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Qdrant is a database that apps call with an API key, so a sign-in page in front of it would block them. Its API key guards every collection instead, and the dashboard asks for the same key.",
    },
    {
      q: "How do I connect from my app or a Qdrant client?",
      a: "In the same project, give your app `QDRANT_URL` with `${{ qdrant.QDRANT_URL }}`, its private address, and `QDRANT_API_KEY` with `${{ qdrant.QDRANT_API_KEY }}`. From outside, use the https address with port 443, as in `QdrantClient(url=\"https://your-address:443\", api_key=\"…\")`: the clients default to port 6333, which only the private address listens on.",
    },
    {
      q: "How do I change the API key?",
      a: "On the qdrant service under Variables, delete `QDRANT__SERVICE__API_KEY`, which Qdrant reads, and `QDRANT_API_KEY`, which your apps reference. Add both again as Sealed with the new key, with `QDRANT_API_KEY` also Exported, and deploy. Apps that reference `${{ qdrant.QDRANT_API_KEY }}` get the new key when they deploy.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Collections and snapshots live on the qdrant-data volume, so they stay across restarts and redeploys. Take a snapshot with `POST /snapshots` before a big change.",
    },
    {
      q: "Does it work with LangChain, LlamaIndex, Dify or n8n?",
      a: "Yes. They all have a Qdrant vector store that takes a URL and an API key. Use the private `QDRANT_URL` for apps in the same project and the https address on port 443 for the rest.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-16",
  pairsWith: [
    "dify",
    "n8n",
    "ollama",
  ],
};

import { group, input, inputRef, qdrant, template } from "../../src/helpers.ts";

const db = qdrant("qdrant", { apiKey: inputRef("API_KEY"), public: true, sizeGb: 10 });

export default template({
  id: "qdrant",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "1.20",
  name: "Qdrant",
  description: "A vector database for RAG and semantic search, with an HTTP API, a web dashboard and an API key.",
  kind: "database",
  category: "database",
  icon: "qdrant",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "Apps and the web dashboard send this to reach your data. Use a long random string.",
      minLength: 32,
    }),
  ],
  services: [db.service],
  volumes: db.volumes,
  groups: [group("Qdrant", ["qdrant"])],
});
