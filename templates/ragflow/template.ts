import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, input, inputRef, mysql, nats, ollama, opensearch, redis, seaweedfs, secret, service, template } from "../../src/helpers.ts";

const version = 1;

/**
 * RAGFlow renders conf/service_conf.yaml from this template with the container's environment on every start. It's
 * upstream's docker/service_conf.yaml.template cut down to the stores this template runs: S3 instead of MinIO, OpenSearch
 * as the document engine, Redis where upstream runs Kvrocks.
 */
const serviceConf = `general:
  heartbeat_interval: 3s
  storage_engine: s3
api:
  host: 0.0.0.0
  http_port: 9380
admin:
  host: 0.0.0.0
  http_port: 9381
mysql:
  name: '\${MYSQL_DBNAME}'
  user: '\${MYSQL_USER}'
  password: '\${MYSQL_PASSWORD}'
  host: '\${MYSQL_HOST}'
  port: \${MYSQL_PORT}
  max_connections: 100
  stale_timeout: 300
  max_allowed_packet: 67108864
os:
  hosts: '\${OPENSEARCH_URL}'
  username: 'admin'
  password: '\${OPENSEARCH_PASSWORD}'
kvrocks:
  db: 1
  username: '\${REDIS_USER}'
  password: '\${REDIS_PASSWORD}'
  host: '\${REDIS_HOST}:\${REDIS_PORT}'
nats:
  host: '\${NATS_HOST}'
  port: \${NATS_PORT}
s3:
  access_key: '\${S3_ACCESS_KEY}'
  secret_key: '\${S3_SECRET_KEY}'
  region: '\${S3_REGION}'
  endpoint_url: '\${S3_ENDPOINT}'
  bucket: 'ragflow'
  signature_version: 'v4'
  addressing_style: 'path'
ingestor:
  host: 0.0.0.0
  port: 9383
  mq_type: 'nats'
  concurrent_workers: 1
  page_concurrency: 2
  compiler_pool_size: 0
file_syncer:
  host: 0.0.0.0
  port: 9384
  max_concurrent_syncs: 5
deepdoc:
  name: 'deepdoc'
  host: 'localhost'
  port: 9388
`;

const confDir = "/etc/ragflow-conf";

// MySQL 9.6 dropped MD5(), which RAGFlow's migration lock calls, so RAGFlow runs on the 8.4 line.
const db = mysql("mysql", { version: "8.4", database: "rag_flow" });
const cache = redis("redis");
const queue = nats("nats");
const search = opensearch("opensearch", { sizeGb: 20 });
const s3 = seaweedfs("s3", { buckets: "ragflow", sizeGb: 20 });
const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 15 });

const app = service("ragflow", {
  image: "infiniflow/ragflow:v1.1.0",
  template: { id: "ragflow", version },
  replaceEntrypoint: true,
  startCommand: ["sh", "-c", `cp ${confDir}/service_conf.yaml.template conf/service_conf.yaml.template && exec ./entrypoint.sh`],
  healthcheck: { path: "/api/v1/system/healthz", timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    DOC_ENGINE: "opensearch",
    STORAGE_IMPL: "s3",
    DB_TYPE: "mysql",
    MYSQL_HOST: db.env.MYSQLHOST,
    MYSQL_PORT: db.env.MYSQLPORT,
    MYSQL_USER: db.env.MYSQLUSER,
    MYSQL_PASSWORD: db.env.MYSQLPASSWORD,
    MYSQL_DBNAME: db.env.MYSQLDATABASE,
    OPENSEARCH_URL: search.env.OPENSEARCH_URL,
    OPENSEARCH_PASSWORD: search.env.OPENSEARCH_PASSWORD,
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_USER: cache.env.REDISUSER,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    NATS_HOST: queue.env.NATS_HOST,
    NATS_PORT: queue.env.NATS_PORT,
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    DEFAULT_SUPERUSER_PASSWORD: inputRef("ADMIN_PASSWORD"),
    RAGFLOW_SECRET_KEY: hex(32),
    CONNECTOR_KEY_BASE64: secret(43, "A-Za-z0-9+/"),
    RAGFLOW_CONNECTOR_KEY: "${{ CONNECTOR_KEY_BASE64 }}=",
  },
});

export default template({
  id: "ragflow",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.1",
  name: "RAGFlow",
  description: "An open-source RAG engine: chat with your documents and get answers that cite them, with Ollama models on your server.",
  category: "ai",
  icon: "ragflow",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin console password",
      hint: "You sign in to RAGFlow's admin console at /admin as admin@ragflow.io with this. Use at least 8 characters with no spaces.",
      minLength: 8,
      maxLength: 128,
      pattern: "[!-~]+",
    }),
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names: a chat model and an embedding model, such as qwen2.5:1.5b nomic-embed-text. Ollama downloads them when it starts.",
      default: "qwen2.5:1.5b nomic-embed-text",
    }),
  ],
  services: [app, db.service, cache.service, queue.service, search.service, s3.service, llm.service],
  volumes: [...db.volumes, ...cache.volumes, ...queue.volumes, ...search.volumes, ...s3.volumes, ...llm.volumes],
  configs: [config("conf", [{ name: "service_conf.yaml.template", content: serviceConf }], [{ service: "ragflow", path: confDir }])],
  groups: [group("RAGFlow", ["ragflow", "mysql", "redis", "nats", "opensearch", "s3", "ollama"])],
});

export const meta: TemplateMeta = {
  tags: ["ragflow", "rag", "llm", "ai", "knowledge base", "document chat", "ollama", "opensearch"],
  website: "https://ragflow.io",
  repository: "https://github.com/infiniflow/ragflow",
  docs: "https://ragflow.io/docs/",
  author: "getployz",
  primaryKeyword: "ragflow self hosted",
  secondaryKeywords: [
    "self host ragflow",
    "ragflow docker",
    "ragflow ollama",
    "deploy ragflow",
    "private rag chatbot",
  ],
  title: "Self-host RAGFlow: chat with your documents on your own server",
  summary: "Run RAGFlow with Ollama on a server you rent: upload PDFs, Word files and notes, and ask questions whose answers cite the passages they came from.",
  about: "RAGFlow is an open-source RAG (retrieval-augmented generation) engine. You put documents into a dataset, RAGFlow reads them with its own layout and OCR models, splits them into chunks and indexes them, and a chat assistant answers questions from those chunks with numbered citations you can click back to the source.\n\nHosting it yourself keeps your documents and questions on your server and replaces a per-seat AI knowledge-base subscription. This template runs RAGFlow the way its Docker Compose file does, with the stores swapped for Ployz's own building blocks: MySQL for accounts and settings, OpenSearch for the search index, Redis as its cache, NATS for its parsing queue, SeaweedFS S3 storage for uploaded files, and Ollama with a small chat model and an embedding model, so it answers with no outside API. You can add OpenAI, Anthropic or any other provider next to Ollama later.",
  minServer: {
    cpus: 4,
    memoryGb: 16,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 29,
    note: "A Hetzner CX43 (8 vCPU, 16 GB memory, 160 GB disk) is €26.49 a month before VAT, as listed on 16 December 2026. RAGFlow and its stores use about 4 GB of memory at rest, OpenSearch alone close to 2 GB; Ollama's models and RAGFlow's document parsing take several more while they work.",
  },
  firstSteps: [
    "Open your RAGFlow address, shown on the ragflow service in the dashboard, and choose **Sign up**. Enter your email, a nickname and a password, then sign in with them. Anyone with the address can sign up, so make your account right after the deploy.",
    "Open **Integrations** → **Models** and choose **Ollama**. Give it an instance name such as `ollama`, set the base URL to `http://`, then the ragflow-ollama service's `PLOYZ_PRIVATE_DOMAIN` from its Variables, then `:11434` (usually `http://ragflow-ollama.internal:11434`), choose **List models**, then **Save**. Ollama shows both models once it has downloaded them; its logs show the progress.",
    "Choose **Set default models** and pick `qwen2.5:1.5b` as the **LLM** and `nomic-embed-text` as the **Embedding** model.",
    "Open **Context** → **Create dataset**, name it, then **+** → **Upload file**, turn on **Parse on creation** and upload a document. Its **Chunks** count fills in once it's parsed. If the file still shows the ▶ parse button and no chunks after a minute, choose ▶ to parse it.",
    "Open **Application** → **Create chat**, open the chat, pick your dataset under **Configuration** → **Datasets** and **Save**. Choose **New conversation** and ask a question about the document: the answer cites the chunks it used as [1], [2] and so on.",
  ],
  faqs: [
    {
      q: "Is self-hosted RAGFlow free?",
      a: "Yes. RAGFlow is open source under the Apache 2.0 license, and so are the stores and Ollama in this template, so you pay only for the server. An outside model provider you add, such as OpenAI, bills you as usual.",
    },
    {
      q: "Who can sign in to my RAGFlow?",
      a: "Anyone who opens the address can sign up for an account, which gets its own datasets and chats. Once your team has its accounts, stop new sign-ups: add the variable `ENABLE_REGISTER` with the value `false` on the ragflow service under Variables and deploy. RAGFlow keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "What is the admin console?",
      a: "RAGFlow's admin console at `/admin` on your address lists users and services, and lets you change a user's password or turn a user off. Sign in as `admin@ragflow.io` with the admin console password you chose at install. That account can't sign in to the main app, so make a normal account for your own datasets.",
    },
    {
      q: "Which models can I use?",
      a: "Any chat and embedding model Ollama runs that fits your server's memory: add its name to `PULL_MODELS` on the ragflow-ollama service and deploy, then choose **List models** on the Ollama instance in RAGFlow. On a CPU server, a model up to about 3B parameters answers in under a minute or two. Under **Integrations** → **Models** you can also add OpenAI, Anthropic, Gemini, OpenRouter or any OpenAI-compatible API with your key.",
    },
    {
      q: "Why does a document take a while to parse?",
      a: "RAGFlow runs its own layout, table and OCR models on the CPU for every page, then sends each chunk to the embedding model. A short text file parses in seconds; a long scanned PDF can take minutes. The dataset's **Logs** page shows each step.",
    },
    {
      q: "Where are my documents and chats kept?",
      a: "Uploaded files are in the S3 store (the ragflow-s3 service), chunks and their vectors in OpenSearch, and accounts, datasets, chats and settings in MySQL. Each has its own volume, so they all survive redeploys. The ragflow service itself keeps nothing, so it can be redeployed or moved freely.",
    },
    {
      q: "Is OpenSearch reachable from outside?",
      a: "No. OpenSearch, MySQL, Redis, NATS, S3 and Ollama have no public address; only RAGFlow's own web app does. OpenSearch also keeps its security plugin on, with an admin password generated at install that only RAGFlow uses.",
    },
    {
      q: "Does RAGFlow send email?",
      a: "Not in this template: no mail server is set up. Sign-up needs no email confirmation, and a forgotten password is reset from the admin console.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["ollama", "litellm", "opensearch"],
};
