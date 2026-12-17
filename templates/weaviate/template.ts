import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["weaviate", "vector database", "embeddings", "rag", "semantic search", "hybrid search", "ai"],
  website: "https://weaviate.io",
  repository: "https://github.com/weaviate/weaviate",
  docs: "https://docs.weaviate.io/weaviate",
  author: "getployz",
  primaryKeyword: "weaviate self hosted",
  secondaryKeywords: [
    "self host weaviate",
    "weaviate docker",
    "weaviate api key",
    "vector database self hosted",
    "pinecone alternative",
  ],
  title: "Self-host Weaviate: a vector database with API-key auth",
  summary: "Run Weaviate, the vector database, on a server you rent. Objects and vectors for RAG, semantic and hybrid search behind an API key, with no per-dimension bill.",
  about: "Weaviate is a vector database written in Go. You store objects with their properties and vectors in collections, then search them by similarity, by keyword with BM25, or both at once with hybrid search, with filters on the properties. It backs retrieval-augmented generation (RAG), semantic search and recommendations, can call embedding and generative models from OpenAI, Cohere, Ollama and others for you, and has clients for Python, TypeScript, Go and Java.\n\nHosting it yourself suits you when a hosted vector database bills a monthly minimum or by the vector dimension, and your app already runs on a server. This template runs Weaviate with API-key auth on, the key you choose at install, and anonymous access off, and keeps its collections on a volume. Apps in the same project connect over the private network with REST and gRPC, and its https address serves the REST and GraphQL API to anyone holding the key.",
  replaces: [
    {
      name: "Weaviate Cloud Flex",
      url: "https://weaviate.io/pricing",
      price: "From $45 a month",
    },
    {
      name: "Pinecone Standard",
      url: "https://www.pinecone.io/pricing/",
      price: "From $50 a month minimum usage",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Weaviate keeps its vector indexes in memory, so plan about 3 GB of memory per million 384-dimension vectors, less with compression.",
  },
  firstSteps: [
    "Your Weaviate address is on the **weaviate** service in the dashboard. Weaviate has no sign-in page or web interface: every request except the health checks needs the API key you chose at install, sent as `Authorization: Bearer <your key>`.",
    "Check it from your computer: `curl https://your-address/v1/meta -H \"Authorization: Bearer <your key>\"` answers with Weaviate's version and modules.",
    "Create your first collection from an app in the same project. With the Python client (`pip install weaviate-client`), connect with `weaviate.connect_to_custom(http_host=host, http_port=8080, http_secure=False, grpc_host=host, grpc_port=50051, grpc_secure=False, auth_credentials=Auth.api_key(key))`, where `host` is `WEAVIATE_HOST` and `key` is `WEAVIATE_API_KEY`. Then `client.collections.create(\"Article\", vector_config=Configure.Vectors.self_provided())`, add objects with `insert_many` and their vectors, and search with `query.near_vector(near_vector=[…], limit=2)`.",
    "In the app that stores embeddings, add the variables `WEAVIATE_HOST` with `${{ weaviate.WEAVIATE_HOST }}`, `WEAVIATE_URL` with `${{ weaviate.WEAVIATE_URL }}` and `WEAVIATE_API_KEY` with `${{ weaviate.WEAVIATE_API_KEY }}`, then deploy it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Weaviate free?",
      a: "Yes. Weaviate's database is open source under the BSD 3-Clause license, with no limit on collections or objects, so you pay only for the server. A few enterprise features, such as expiring database users, need a paid license key and stay off without one.",
    },
    {
      q: "Who can reach my Weaviate?",
      a: "Anyone can reach its address, but anonymous access is off: reading or changing data takes the API key, sent as `Authorization: Bearer <key>`, or Weaviate answers `401`. Only the health checks under `/v1/.well-known/` answer without it. You choose the key at install. It signs in as the `admin` user, which may do everything; it's sealed, and only services in your project read it.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Weaviate is a database that apps call with an API key, so a sign-in page in front of it would block them. Its API key guards every collection instead.",
    },
    {
      q: "Can I use the Python or TypeScript client from my laptop?",
      a: "Partly. Weaviate's current clients send queries and batch imports over gRPC on port 50051, and your Weaviate's https address carries HTTP/1.1, not gRPC, so they work from apps in the same project, which reach both ports on the private address. From outside, use the REST and GraphQL API on the https address, such as `POST /v1/graphql` with a `nearVector` query, or run your script as a service in the project.",
    },
    {
      q: "How do I change the API key?",
      a: "On the weaviate service under Variables, delete `AUTHENTICATION_APIKEY_ALLOWED_KEYS`, which Weaviate reads, and `WEAVIATE_API_KEY`, which your apps reference. Add both again as Sealed with the new key, with `WEAVIATE_API_KEY` also Exported, and deploy. Apps that reference `${{ weaviate.WEAVIATE_API_KEY }}` get the new key when they deploy.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Collections, objects and vectors live on the weaviate-data volume, so they stay across restarts and redeploys. Weaviate turns its collections read-only when that volume is 90% full, so grow the volume before it fills.",
    },
    {
      q: "Can Weaviate make the embeddings for me?",
      a: "Yes. Its API-based modules are on, so a collection can use `text2vec-openai`, `text2vec-cohere`, `text2vec-ollama` and others: set the vectorizer when you create the collection, and send your model provider's key with each request, such as the `X-OpenAI-Api-Key` header. A collection created without a vectorizer takes the vectors you send.",
    },
  ],
  license: "BSD-3-Clause",
  licenseNote: "Weaviate's database is BSD 3-Clause; the enterprise features in its `wl` directory are under Weaviate's own license and stay off without a license key.",
  verified: "2026-12-17",
  pairsWith: [
    "ollama",
    "n8n",
    "dify",
  ],
};

import { group, input, inputRef, template, weaviate } from "../../src/helpers.ts";

const db = weaviate("weaviate", { apiKey: inputRef("API_KEY"), public: true, sizeGb: 10 });

export default template({
  id: "weaviate",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "1.41",
  name: "Weaviate",
  description: "A vector database for RAG, semantic and hybrid search, with REST, GraphQL and gRPC APIs behind an API key you choose.",
  kind: "database",
  category: "database",
  icon: "weaviate",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "Apps send this to reach your data. Use at least 32 characters made of letters, digits, dashes and underscores.",
      minLength: 32,
      maxLength: 256,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [db.service],
  volumes: db.volumes,
  groups: [group("Weaviate", ["weaviate"])],
});
