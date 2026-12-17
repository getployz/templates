# RAGFlow

[RAGFlow](https://ragflow.io) is an open-source RAG engine: put documents into a dataset, and a chat assistant answers questions from them with numbered citations back to the passages it used. This template runs RAGFlow 1.1 with MySQL, OpenSearch, Redis, NATS, SeaweedFS S3 storage and Ollama, so it answers with local models and no outside API.

## What gets deployed

- **ragflow** (`infiniflow/ragflow:v1.1.0`) on port `80` with the public address. One process serves the web app, the API and the admin console, and parses documents in the background. It keeps nothing on disk.
- **mysql** (MySQL 8.4): accounts, datasets, chats and settings. MySQL 9 dropped the `MD5()` function RAGFlow's migrations call, so this template stays on the 8.4 LTS line.
- **opensearch** (OpenSearch 3): the document engine that holds chunks and their vectors, with the security plugin on and a generated admin password only RAGFlow uses.
- **redis**: RAGFlow's cache and sessions, in place of the Kvrocks server upstream's Compose file runs.
- **nats** (NATS 2.15 with JetStream): the queue RAGFlow parses documents from.
- **s3** (SeaweedFS): uploaded files, in the `ragflow` bucket.
- **ollama**: the chat and embedding models you name in **Models to download** (`qwen2.5:1.5b` and `nomic-embed-text` by default).

Only **ragflow** has a public address. Every store has its own volume and a generated password or key.

## Install

In the Ployz dashboard, choose **Create**, pick RAGFlow from the templates, choose the admin console password, then **Stage template** and **Deploy**. OpenSearch takes a minute to start, and Ollama downloads its models in the background after it starts.

## First run

1. Open the address on the **ragflow** service and choose **Sign up**. Enter an email, a nickname and a password, then sign in. Anyone with the address can sign up, so make your account right after the deploy.
2. Open **Integrations** → **Models** → **Ollama**. Name the instance `ollama`, paste the `OLLAMA_BASE_URL` shown on the **ollama** service's Variables as the base URL, choose **List models**, then **Save**.
3. Choose **Set default models**: `qwen2.5:1.5b` as the LLM and `nomic-embed-text` as the Embedding model.
4. Open **Context** → **Create dataset**, then **+** → **Upload file** with **Parse on creation** on.
5. Open **Application** → **Create chat**, attach the dataset under **Configuration**, save, and ask a question in a new conversation. The answer cites the chunks it used.

To stop new sign-ups, set `ENABLE_REGISTER` to `false` on the **ragflow** service and deploy.

## Admin console

`/admin` on your address opens RAGFlow's admin console. Sign in as `admin@ragflow.io` with the admin console password you chose at install. RAGFlow reads that password only when it first creates the account.

## Email

No mail server is set up, and RAGFlow sends nothing without one. Sign-up needs no confirmation.

## Not included

Upstream's optional services: Infinity or Elasticsearch as the document engine, the text-embeddings-inference server, the code sandbox for agents (it needs the Docker socket) and the MCP listener on its own port.
