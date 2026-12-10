# Langflow

Langflow is a visual editor for AI apps: wire models, prompts, tools, vector stores and agents together on a canvas, try them in the Playground, and call them from your code over a REST API. This template runs it with PostgreSQL behind your Ployz login.

## What gets deployed

- **langflow** (`langflowai/langflow:1.14.0`) exposed on port `7860` with its `/health_check`, behind the Ployz login.
- **langflow-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for flows, users, API keys and global variables, wired over private networking.
- **langflow-data** volume (2 GB) for uploaded files and knowledge bases, and **langflow-postgres-data** for the database.

## Install

In the Ployz dashboard, choose **Create**, pick Langflow from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Langflow address from the service in the Ployz dashboard and choose **Continue with Ployz**. Langflow opens signed in: the template turns its own login off (`LANGFLOW_AUTO_LOGIN`), so the Ployz login is the only one, and everyone in your organization works as the same Langflow user. The Ployz login guards the public address only: any other service on your servers can reach Langflow on the private network without a login, so run only services you trust on them.

Your apps call flows on `/api/v1/run/…`, `/api/v1/webhook/…` and `/api/v1/responses`, which skip the Ployz login. Langflow asks for one of its API keys on every such call; create keys under **Settings → Langflow API Keys**.

## Install via CLI

```bash
ployz template install langflow
ployz deploy
```
