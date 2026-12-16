# Dify

Dify is a source-available platform for building LLM apps: chatbots, agents and workflows on a visual canvas, with knowledge bases from your own documents. This template runs Dify's own services the way its Docker Compose file does, with PostgreSQL, Redis, Qdrant for knowledge-base vectors and SeaweedFS for files, behind one https address.

## What gets deployed

- **dify** (`caddy:2`) on port `8080` with the public address. It routes the console API, the app API (`/v1`), files and MCP to **api**, plugin webhooks (`/e/`) to **plugin-daemon**, and everything else to **web**, as Dify's nginx does.
- **api** (`langgenius/dify-api:1.21.0`, mode `api`) on port `5001`. It runs the database migrations on start.
- **worker** (the same image, mode `worker`): Celery, for indexing documents, mail and workflow tasks.
- **beat** (the same image, mode `beat`): Celery's scheduler, for scheduled triggers and clean-ups.
- **web** (`langgenius/dify-web:1.21.0`) on port `3000`: the console and published web apps.
- **sandbox** (`langgenius/dify-sandbox:0.2.15`) on port `8194`: runs the code in workflow Code nodes.
- **plugin-daemon** (`langgenius/dify-plugin-daemon:0.6.18-local`) on port `5002`: installs and runs plugins such as model providers and tools.
- **ssrf-proxy** (`ubuntu/squid:7.2-26.04`) on port `3128`: the sandbox and HTTP Request nodes reach the internet only through it, and it refuses private addresses.
- **postgres**, **redis**, **qdrant** and **s3** (SeaweedFS), each with its own volume and a generated password or key.

No Dify service keeps a volume: uploaded files go to the `dify` bucket and plugin packages to `dify-plugins` in SeaweedFS.

## Install

In the Ployz dashboard, choose **Create**, pick Dify from the templates, then **Stage template** and **Deploy**. The first start runs Dify's migrations, which take a minute or two.

## First run

1. Open the address on the **dify** service. Dify opens on **Setting up an admin account**: the first person to fill it in becomes the owner, so do it right after the deploy.
2. Sign in, open **Integrations** → **Model Provider**, install a provider from the marketplace (OpenAI, Anthropic, Ollama and more), and add your API key or model.
3. In **Studio**, choose **Create from Blank**, pick **Chatflow**, choose your model in the LLM node, and try it in **Preview**.
4. For answers from your documents, open **Knowledge**, upload a file, pick **High Quality** with an embedding model, and add the knowledge base to a Knowledge Retrieval node.

Dify keeps its own accounts, so there's no Ployz login in front of it: published web apps, the API and plugin webhooks have to answer visitors and programs too.

## Email

Without mail settings Dify sends nothing: invites show a link to copy, and **Forgot password** can't send a code. Set `MAIL_TYPE=smtp`, `MAIL_DEFAULT_SEND_FROM`, `SMTP_SERVER`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` and `SMTP_USE_TLS` on the **api** and **worker** services and deploy.

## Not included

The websocket service for live co-editing of workflows (`ENABLE_COLLABORATION_MODE` is off), Dify's agent backend and its shell sandbox, the KnowledgeFS services. Remote plugin debugging listens on port 5003 of the plugin-daemon's private address only, since Ployz has no public TCP ports.
