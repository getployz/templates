# Sim

Sim is a visual builder for AI agent workflows: Agent, API, Function, Condition and integration blocks on a canvas, run by hand, on a schedule, from a webhook, or as an API or chat you deploy. This template self-hosts Sim on your own server with everything it needs, including PostgreSQL with pgvector for knowledge bases.

## What gets deployed

- **sim** (`ghcr.io/simstudioai/simstudio`) on port `3000`, the app and its API, with `/api/health` as its health check.
- **realtime** (`ghcr.io/simstudioai/realtime`) on port `3002`, the Socket.IO server the workflow editor keeps a live connection to. It has its own https address because your browser connects to it directly, and it only accepts browsers signed in to your Sim. Before each deploy it applies Sim's database migrations, the same `db:migrate` upstream runs in its migrations container.
- **cron** (`ghcr.io/simstudioai/cron`), Sim's scheduler, which calls the app's job endpoints with a generated secret every minute: scheduled workflows, polling triggers and knowledge-base syncs.
- **postgres** (the shared `postgres()` block, in its VectorChord build, which ships pgvector) with the **postgres-data** volume, holding workflows, runs, logs, accounts and knowledge-base vectors.
- **redis** (the shared `redis()` block) for queues, rate limits and pub/sub between the app and realtime.
- **s3** (SeaweedFS, from the shared `seaweedfs()` block) on its own https address, holding uploads and knowledge-base documents in the `sim` and `sim-execution-files` buckets. Sim hands your browser signed links to upload and download straight from it.

All three Sim services run the same release, which upstream requires. The template generates Sim's auth secret, encryption keys, internal API secret and scheduler secret at install.

## Install

In the Ployz dashboard, choose **Create**, pick Sim from the templates, optionally enter an Ollama address (below), then **Stage template** and **Deploy**. The app image is about 5.5 GB, so the first deploy takes a few minutes to pull it.

## First run

1. Open your Sim address from the **sim** service in the Ployz dashboard, choose **Sign up** and create your account. Sim needs no email confirmation and opens your workspace.
2. Add a model key under **Settings**, then **BYOK**, or use Ollama (below).
3. Open the **default-agent** workflow, connect an **Agent** block to **Start**, pick a model and choose **Run**.
4. Create a **Knowledge base**, upload a document, and add the **Knowledge** block to a workflow.

## Accounts

Sim keeps its own accounts, so there's no Ployz login in front of it: webhooks, deployed APIs and chats must be reachable from outside. Anyone who reaches the address can sign up and gets their own workspace. Once your team is in, add the variable `REGISTRATION_MODE` with the value `closed` on the **sim** service and deploy.

Sim sends no email in this template: there's no email confirmation, and with no mail provider configured Sim logs only that an email wasn't sent, never its contents. Invite teammates with a link from the workspace's settings.

## Models on your own servers

Add the Ollama template to the same environment and enter `http://ollama:11434` as the Ollama address at install, or set `OLLAMA_URL` on the **sim** service later. Ollama's models then show up in the Agent block's model list. To embed knowledge bases with Ollama instead of OpenAI, add `KB_EMBEDDING_MODEL` with `ollama/nomic-embed-text` and `EMBEDDING_OUTPUT_DIMS` with `768` on the **sim** service, add `nomic-embed-text` to the ollama service's `PULL_MODELS` variable, and deploy before you create a knowledge base. A knowledge base keeps the embedding model it was created with.

## Chat and Copilot

Sim's Chat home page and Copilot run on Sim's hosted agent and need a `COPILOT_API_KEY` from sim.ai, so the template sets `NEXT_PUBLIC_CHAT_DISABLED` and the workspace opens on your workflows. To use them, add the key as a Sealed variable on the **sim** service, delete `NEXT_PUBLIC_CHAT_DISABLED`, and deploy.

## Upstream

- Website: https://sim.ai
- Self-hosting docs: https://docs.sim.ai/self-hosting
- Source: https://github.com/simstudioai/sim (Apache-2.0; enterprise features under `apps/sim/ee` have their own license)
