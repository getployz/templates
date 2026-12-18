# Skyvern

Skyvern is an open-source AI agent that runs tasks in a real browser. You describe what you want in plain language, and it opens the page, reads a screenshot, then clicks, types, logs in and downloads until the task is done. You can chain tasks into workflows and run them on a schedule or through its API. This template self-hosts Skyvern with the same services as its Docker Compose file.

## What gets deployed

- **skyvern** (`public.ecr.aws/skyvern/skyvern`), the API and the agent's Chromium, public on port `8000`. It migrates its database on each start, and on the first start creates Skyvern's organization and its API key. API callers send that key, so there's no Ployz login in front of it. Its health check is Skyvern's `/api/v1/heartbeat`.
- **skyvern-ui** (`public.ecr.aws/skyvern/skyvern-ui`), the web UI on port `8080`, behind the Ployz login. Skyvern's open-source UI has no accounts: its server reads the organization key from the shared volume and signs every visitor in with a short-lived session.
- **skyvern-postgres** (PostgreSQL), which holds agents, workflows, runs and settings.
- **skyvern-data**, a 10 GB volume shared by skyvern and skyvern-ui, with screenshots, recordings, downloads, browser profiles, the encrypted credential vault and the organization key.

The install form asks for an OpenAI-compatible model that reads images: its API base URL, model name and API key. Skyvern uses it for every prompt, task and AI step. The template generates Skyvern's JWT secret and encryption key and turns encryption on. Screenshots and recordings reach your browser as links the API signs itself, so Skyvern's internal artifact file server stays private. Telemetry to Skyvern is off, and the API doesn't log request bodies.

## First run

1. Open the address on the skyvern-ui service and choose **Continue with Ployz**.
2. Ignore the **Unable to verify Skyvern API key** banner at the top: it's a check for a Skyvern on your own laptop and always shows on a server.
3. On **Home**, type a task and a website and run it. Watch the browser live on the run's page.
4. For repeat jobs, build an agent under **Agents** → **New Agent** and schedule it under **Schedules**.

## Notes

- **Changing the model:** edit OPENAI_COMPATIBLE_API_BASE, OPENAI_COMPATIBLE_MODEL_NAME and OPENAI_COMPATIBLE_API_KEY on the skyvern service's **Variables** tab and deploy.
- **API key:** **Settings** → **API Key** shows a browser session token that works for an hour, for trying the API and SDKs. The open-source UI doesn't show the long-lived organization key; Skyvern keeps it on the skyvern-data volume for its UI.
- **Email:** Skyvern has no accounts, so it sends no sign-in or reset email.
- **One server:** skyvern and skyvern-ui share the skyvern-data volume, so both run on the same server. Each running task uses its own Chromium; plan on about 1 GB of memory per task you run at once.

Upstream: [skyvern.com](https://www.skyvern.com), [GitHub](https://github.com/Skyvern-AI/skyvern), [self-hosting docs](https://www.skyvern.com/docs/self-hosted/overview).
