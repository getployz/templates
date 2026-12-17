import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, input, inputRef, ref, service, template, volume } from "../../src/helpers.ts";

const version = 2;

const caddyfile = `:8000 {
	@open path /api/v2/heartbeat
	@bearer header Authorization "Bearer {$CHROMA_TOKEN}"
	@token header X-Chroma-Token "{$CHROMA_TOKEN}"
	handle @open {
		reverse_proxy {$CHROMA_SERVER}
	}
	handle @bearer {
		reverse_proxy {$CHROMA_SERVER}
	}
	handle @token {
		reverse_proxy {$CHROMA_SERVER}
	}
	handle {
		respond "Unauthorized" 401
	}
}
`;

const gateway = service("chroma", {
  image: "caddy:2",
  template: { id: "chroma", version },
  healthcheck: { path: "/api/v2/heartbeat", port: 8000, timeoutSeconds: 60 },
  public: { port: 8000 },
  env: {
    CHROMA_TOKEN: { value: inputRef("TOKEN"), exported: true },
    CHROMA_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8000", exported: true },
    CHROMA_SERVER: `${ref("server", "PLOYZ_PRIVATE_DOMAIN")}:8000`,
  },
});

const server = service("server", {
  image: "chromadb/chroma:1.5.9",
  healthcheck: { path: "/api/v2/heartbeat", port: 8000, timeoutSeconds: 120 },
  env: {},
});

export default template({
  id: "chroma",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.5",
  name: "Chroma",
  description: "The open-source vector database for AI apps, with its HTTP API behind a token you choose and collections on a volume.",
  kind: "database",
  category: "database",
  icon: "chroma",
  inputs: [
    input.secret("TOKEN", {
      label: "Access token",
      hint: "Clients send this as a bearer token to reach Chroma. Use at least 32 characters made of letters, digits, dashes and underscores.",
      minLength: 32,
      maxLength: 256,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [gateway, server],
  volumes: [volume("chroma-data", [{ service: "server", path: "/data" }], { sizeGb: 10 })],
  configs: [config("chroma-gateway", [{ name: "Caddyfile", content: caddyfile }], [{ service: "chroma", path: "/etc/caddy" }])],
  groups: [group("Chroma", ["chroma", "server"])],
});

export const meta: TemplateMeta = {
  tags: ["chroma", "chromadb", "vector database", "embeddings", "rag", "semantic search", "ai"],
  website: "https://www.trychroma.com",
  repository: "https://github.com/chroma-core/chroma",
  docs: "https://docs.trychroma.com",
  author: "getployz",
  primaryKeyword: "chromadb self hosted",
  secondaryKeywords: [
    "self host chroma",
    "chroma docker",
    "chromadb server",
    "chromadb authentication",
    "vector database self hosted",
  ],
  title: "Self-host ChromaDB: a vector database server with token auth",
  summary: "Run a Chroma server on a server you rent, with a token in front of its API and collections on a volume. Embeddings for RAG and semantic search, no usage bill.",
  about: "Chroma is an open-source vector database built for AI apps. You add documents with their embeddings and metadata to collections, then query them by similarity with metadata and full-text filters. It's the default vector store in many LangChain and LlamaIndex tutorials, and its Python and JavaScript clients talk to a Chroma server over HTTP.\n\nChroma 1.x has no sign-in of its own, so a Chroma server on a public address answers anyone. This template puts a small gateway in front of its public address that lets a request through only with the access token you choose at install, and keeps Chroma itself on the private network with its collections on a volume. Apps in the same project and clients on your laptop use the same token.",
  replaces: [
    {
      name: "Chroma Cloud Team",
      url: "https://www.trychroma.com/pricing",
      price: "$250 a month plus usage",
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Chroma keeps the vector index of the collections you query in memory, so add memory as your collections grow.",
  },
  firstSteps: [
    "Your Chroma address is on the **chroma** service in the dashboard. Chroma has no sign-in page or web interface: every request except the heartbeat needs the access token you chose at install, and opening the address in a browser answers `Unauthorized`.",
    "Connect from Python with `pip install chromadb`, then `client = chromadb.HttpClient(host=\"your-address\", port=443, ssl=True, headers={\"Authorization\": \"Bearer <your token>\"})`, and check it with `client.heartbeat()`.",
    "Create your first collection and query it: `docs = client.get_or_create_collection(\"docs\")`, `docs.add(ids=[\"1\", \"2\"], embeddings=[[0.1, 0.2, 0.3], [0.9, 0.8, 0.7]], documents=[\"Ployz\", \"Chroma\"])`, then `docs.query(query_embeddings=[[0.1, 0.2, 0.3]], n_results=1)`.",
    "In an app in the same project, add the variables `CHROMA_URL` with `${{ chroma.CHROMA_URL }}` and `CHROMA_TOKEN` with `${{ chroma.CHROMA_TOKEN }}`, then deploy it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Chroma free?",
      a: "Yes. Chroma is open source under the Apache 2.0 license, with no limit on collections or records, so you pay only for the server.",
    },
    {
      q: "Who can reach my Chroma?",
      a: "Anyone can reach its address, but the gateway answers `401 Unauthorized` unless a request carries your token, as `Authorization: Bearer <token>` or `X-Chroma-Token: <token>`. Only the heartbeat, `/api/v2/heartbeat`, answers without it. Chroma itself has no public address, but it has no auth of its own: any service on your Servers can reach the chroma-server service's private address without the token, so run only services you trust there. The token is the one you chose at install; it's sealed, and only services in your project read it.",
    },
    {
      q: "Doesn't Chroma have its own authentication?",
      a: "Not any more. Chroma removed its built-in token and basic auth in 1.0, and the old `CHROMA_SERVER_AUTHN_*` variables are silently ignored, so a server set up from an older guide answers anyone. The gateway in this template does the token check instead, with the same headers the old auth used, so clients configured for Chroma's token auth keep working.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Chroma is a database that apps and scripts call with a token, so a sign-in page in front of it would block them. The access token guards every collection instead.",
    },
    {
      q: "How do I connect from my app or LangChain?",
      a: "In the same project, give your app `CHROMA_URL` with `${{ chroma.CHROMA_URL }}`, the gateway's private address, and `CHROMA_TOKEN` with `${{ chroma.CHROMA_TOKEN }}`, and send the token as `Authorization: Bearer <token>`. From outside, use the https address on port 443 with `ssl=True`. LangChain's and LlamaIndex's Chroma stores take a `chromadb.HttpClient`, so build one with the token header and pass it in as `client`.",
    },
    {
      q: "How do I change the token?",
      a: "On the chroma service under Variables, delete `CHROMA_TOKEN` and add it again as Sealed and Exported with the new token, then deploy. Apps that reference `${{ chroma.CHROMA_TOKEN }}` get the new token when they deploy.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Chroma keeps its collections in `/data` on the chroma-data volume, so they stay across restarts and redeploys.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: [
    "ollama",
    "open-webui",
    "n8n",
  ],
};
