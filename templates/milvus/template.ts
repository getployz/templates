import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["milvus", "vector database", "embeddings", "rag", "semantic search", "hybrid search", "ai"],
  website: "https://milvus.io",
  repository: "https://github.com/milvus-io/milvus",
  docs: "https://milvus.io/docs",
  author: "getployz",
  primaryKeyword: "milvus self hosted",
  secondaryKeywords: [
    "self host milvus",
    "milvus standalone docker",
    "milvus docker",
    "vector database self hosted",
    "zilliz cloud alternative",
  ],
  title: "Self-host Milvus: a vector database for RAG and semantic search",
  summary: "Run Milvus standalone, the open-source vector database, on a server you rent. Vectors for RAG and semantic search behind a password, with segments kept in S3.",
  about: "Milvus is a vector database built for similarity search at scale. You store vectors with scalar fields in collections, index them with HNSW, IVF or DiskANN, and search them by similarity, by keyword with BM25 full-text search, or both at once with hybrid search, with filters on the fields. It backs retrieval-augmented generation (RAG), semantic search, recommendations and image search, and has clients for Python, Node.js, Go and Java plus a REST API.\n\nHosting it yourself suits you when a managed vector database bills by the compute unit or the vector, and your app already runs on a server. This template runs Milvus standalone with user authentication on and a `root` password you choose at install. Collection data, indexes and the write-ahead log go to RustFS, an S3-compatible store in the same project, and Milvus's metadata lives in its embedded etcd on a volume. Apps in the same project connect over the private network with gRPC or REST, and its https address serves the REST API to anyone holding the password.",
  replaces: [
    {
      name: "Zilliz Cloud Dedicated Standard",
      url: "https://zilliz.com/pricing",
      price: "From $126 a month",
    },
    {
      name: "Pinecone Standard",
      url: "https://www.pinecone.io/pricing/",
      price: "From $50 a month minimum usage",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Milvus idles at about 250 MB, and a loaded collection keeps its index in memory, about 3.5 GB per million 768-dimension vectors with HNSW.",
  },
  firstSteps: [
    "Your Milvus address is on the **milvus** service in the dashboard. Milvus has no sign-in page or web interface: every request needs the `root` password you chose at install, sent as `Authorization: Bearer root:<your password>`.",
    "Check it from your computer: `curl -X POST https://your-address/v2/vectordb/collections/list -H \"Authorization: Bearer root:<your password>\" -d '{}'` answers `{\"code\":0,\"data\":[]}`.",
    "Create your first collection and search it: `POST /v2/vectordb/collections/create` with `{\"collectionName\": \"quick\", \"dimension\": 4}`, then `POST /v2/vectordb/entities/insert` with `{\"collectionName\": \"quick\", \"data\": [{\"id\": 1, \"vector\": [0.1, 0.2, 0.3, 0.4]}]}`, and `POST /v2/vectordb/entities/search` with `{\"collectionName\": \"quick\", \"data\": [[0.1, 0.2, 0.3, 0.4]], \"limit\": 3}`.",
    "In the app that stores embeddings, add the variables `MILVUS_URI` with `${{ milvus.MILVUS_URI }}` and `MILVUS_TOKEN` with `root:` followed by your password, then deploy it. With pymilvus, that's `MilvusClient(uri=os.environ[\"MILVUS_URI\"], token=os.environ[\"MILVUS_TOKEN\"])`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Milvus free?",
      a: "Yes. Milvus is open source under the Apache 2.0 license, with no limit on collections or vectors, so you pay only for the server.",
    },
    {
      q: "Who can reach my Milvus?",
      a: "Anyone can reach its address, but user authentication is on: listing, reading or changing collections takes a Milvus user and password, or Milvus answers `user hasn't authenticated`. The template signs `root`, which may do everything, in with the password you chose at install. Only services in your project see the health and metrics port.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Milvus is a database that apps call with a user and password, so a sign-in page in front of it would block them. Its own authentication guards every collection instead.",
    },
    {
      q: "Can I use pymilvus or the Node.js SDK from my laptop?",
      a: "Partly. Milvus's SDKs talk gRPC on port 19530, and your Milvus's https address carries HTTP/1.1, not gRPC, so they work from apps in the same project, which reach the private address. From outside, use the REST API on the https address, such as `POST /v2/vectordb/entities/search`, or run your script as a service in the project.",
    },
    {
      q: "How do I change the root password?",
      a: "Milvus reads the install password only on its first start and keeps a hash of it after that, so changing the variable does nothing. Change it from Milvus itself: `POST /v2/vectordb/users/update_password` with `{\"userName\": \"root\", \"password\": \"<old>\", \"newPassword\": \"<new>\"}`, then on the milvus service under Variables delete `MILVUS_PASSWORD`, add it again as Sealed and Exported with the new password, deploy, and update the token in your apps. You can also create users with their own roles through `/v2/vectordb/users/create` and `/v2/vectordb/roles/create`.",
    },
    {
      q: "Where is my data kept?",
      a: "Collection data, indexes and the write-ahead log are in the `milvus` bucket of the s3 service, RustFS, on the s3-data volume. Milvus's metadata, which collections exist and where their files are, is in its embedded etcd on the milvus-data volume. Both stay across restarts and redeploys; keep the two together, since neither is useful without the other.",
    },
    {
      q: "Does it work with LangChain, LlamaIndex, Dify or n8n?",
      a: "Yes. They all have a Milvus vector store that takes a URI and a token. Use `${{ milvus.MILVUS_URI }}` for apps in the same project and `root:<your password>` as the token.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 655,
    services: {
      milvus: 581,
      s3: 74,
    },
    diskMb: 24,
  },
  pairsWith: [
    "ollama",
    "dify",
    "n8n",
  ],
};

import { config, group, input, inputRef, rustfs, service, template, volume } from "../../src/helpers.ts";

const s3 = rustfs("s3", { buckets: "milvus" });

const milvus = service("milvus", {
  image: "milvusdb/milvus:v3.0.8",
  template: { id: "milvus", version: 2 },
  startCommand: ["milvus", "run", "standalone"],
  healthcheck: { path: "/healthz", port: 9091, timeoutSeconds: 300 },
  public: { port: 19530 },
  env: {
    DEPLOY_MODE: "STANDALONE",
    ETCD_USE_EMBED: "true",
    ETCD_DATA_DIR: "/var/lib/milvus/etcd",
    ETCD_CONFIG_PATH: "/etc/milvus-etcd/embedEtcd.yaml",
    MQ_TYPE: "woodpecker",
    MINIO_ADDRESS: "${{ s3.PLOYZ_PRIVATE_DOMAIN }}",
    MINIO_PORT: "8333",
    MINIO_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    MINIO_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    MINIO_REGION: s3.env.S3_REGION,
    MINIO_BUCKETNAME: "milvus",
    COMMON_SECURITY_AUTHORIZATIONENABLED: "true",
    COMMON_SECURITY_DEFAULTROOTPASSWORD: inputRef("ROOT_PASSWORD"),
    LOG_LEVEL: "warn",
    MILVUS_URI: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:19530", exported: true },
    MILVUS_USER: { value: "root", exported: true },
    MILVUS_PASSWORD: { value: inputRef("ROOT_PASSWORD"), exported: true },
  },
});

export default template({
  id: "milvus",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "3.0",
  name: "Milvus",
  description: "A vector database for RAG, semantic and hybrid search, standalone with its data in S3 and a root password you choose.",
  kind: "database",
  category: "database",
  icon: "milvus",
  inputs: [
    input.secret("ROOT_PASSWORD", {
      label: "Root password",
      hint: "Apps sign in to Milvus as root with this. Use 12 to 72 letters, digits, dashes and underscores.",
      minLength: 12,
      maxLength: 72,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [milvus, s3.service],
  volumes: [volume("milvus-data", [{ service: "milvus", path: "/var/lib/milvus" }]), ...s3.volumes],
  configs: [
    config(
      "etcd",
      [
        {
          name: "embedEtcd.yaml",
          content: "listen-client-urls: http://127.0.0.1:2379\nadvertise-client-urls: http://127.0.0.1:2379\nlisten-peer-urls: http://127.0.0.1:2380\nquota-backend-bytes: 4294967296\nauto-compaction-mode: revision\nauto-compaction-retention: \"1000\"\n",
        },
      ],
      [{ service: "milvus", path: "/etc/milvus-etcd" }],
    ),
    ...s3.configs,
  ],
  groups: [group("Milvus", ["milvus", "s3"])],
});
