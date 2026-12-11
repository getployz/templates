# Langfuse

Langfuse is an open-source LLM engineering platform and a self-hosted alternative to LangSmith: it traces every LLM call, tool call and agent step in your app, with cost, latency and token usage, and adds evals, prompt management, datasets and dashboards on top. This template runs Langfuse v4 with PostgreSQL, ClickHouse, Redis and S3 storage, the same services as Langfuse's own Docker Compose file.

## What gets deployed

- **langfuse** (`langfuse/langfuse:4`) on port `3000`, public, with the `/api/public/health` check. It runs Langfuse's PostgreSQL and ClickHouse migrations when it starts, then serves the UI, the API and trace ingestion. It keeps no volume.
- **worker** (`langfuse/langfuse-worker:4`) turns ingested events into traces in ClickHouse and runs evaluations, exports and other background jobs. Its check is the worker's `/api/health`. It starts after langfuse and keeps no volume.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, projects, prompts, API keys and settings.
- **clickhouse** (`clickhouse/clickhouse-server:26.3.62.3`) for traces, observations and scores. It's held at the release Langfuse's own Docker Compose file runs until Langfuse's migrations support newer ClickHouse: from 26.3.78 and 26.8.61 on, ClickHouse refuses a settings change one of them makes ([ClickHouse#136629](https://github.com/ClickHouse/ClickHouse/pull/136629)).
- **redis** (`redis:8.2`) for the ingestion queue and caches.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `langfuse` bucket for raw events, media attachments and batch exports. It's public because SDKs upload media and browsers download media and exports with short-lived signed links; every request needs the store's keys or a signed link.

`NEXTAUTH_SECRET`, `SALT`, `ENCRYPTION_KEY` and every database password are generated at install.

## Install

In the Ployz dashboard, choose **Create**, pick Langfuse from the templates, and fill in:

- **Your email** and **Your name**: the account you sign in with.
- **Your password**: at least 8 characters. The deploy stops with a message if it's shorter; set `LANGFUSE_INIT_USER_PASSWORD` on the langfuse service to a longer one and deploy again.
- **Organization name**: your first Langfuse organization.

Then choose **Stage template** and **Deploy**. Langfuse's headless setup (`LANGFUSE_INIT_*`) creates the organization and your account as its owner on the first start, and `AUTH_DISABLE_SIGNUP=true` turns public sign-up off, so nobody else can make an account on your address.

## First sign-in

Open your Langfuse address from the langfuse service in the Ployz dashboard and sign in with your email and password. Choose **New project**, then the project's **Settings** → **API Keys** → **Create new API key**.

Langfuse keeps its own accounts, so there's no Ployz login in front of it. Your apps send traces to the same address with their API keys.

## Send your first trace

Set these where your app runs:

```bash
export LANGFUSE_PUBLIC_KEY="your public key"
export LANGFUSE_SECRET_KEY="sk-lf-..."
export LANGFUSE_BASE_URL="https://langfuse.example.com"   # your Langfuse address
```

With Python:

```python
from langfuse import get_client

langfuse = get_client()
with langfuse.start_as_current_observation(as_type="span", name="hello") as span:
    span.update(input="hi", output="hello from Ployz")
langfuse.flush()
```

The trace appears under **Tracing** within a few seconds. Langfuse v4 accepts the current SDKs only: Python SDK v3 or newer, JS/TS SDK v4 or newer, or any OpenTelemetry exporter pointed at `/api/public/otel`.

## Teammates

Set up [email](#email) first, then invite people under **Organization settings** → **Members**. Sign-up is off, so to let them create their accounts, set `AUTH_EMAIL_VERIFICATION_REQUIRED` to `true` and `AUTH_DISABLE_SIGNUP` to `false` on the langfuse service and deploy. They sign up with the invited email and confirm it with a code Langfuse emails them. Then set `AUTH_DISABLE_SIGNUP` back to `true` and deploy again. Don't open sign-up without email verification: anyone who signs up with an invited address gets that invite.

Langfuse applies the `LANGFUSE_INIT_*` variables on every start, so your install account stays an owner of the first organization. To manage that account like any other, remove the `LANGFUSE_INIT_USER_EMAIL`, `LANGFUSE_INIT_USER_NAME` and `LANGFUSE_INIT_USER_PASSWORD` variables from the langfuse service and deploy.

## Email

The template doesn't set up email, so invites and password resets aren't sent. To send them, add `SMTP_CONNECTION_URL` (a Sealed variable such as `smtp://user:password@smtp.example.com:587`) and `EMAIL_FROM_ADDRESS` on the langfuse and worker services, then deploy.

## License

Langfuse is open source under the [MIT license](https://github.com/langfuse/langfuse/blob/main/LICENSE), apart from its `ee` folders. A few enterprise features, such as SCIM, audit logs, data retention and project-level roles, need a license key from Langfuse.

## Links

- [Langfuse self-hosting docs](https://langfuse.com/self-hosting)
- [Langfuse on GitHub](https://github.com/langfuse/langfuse)
- [SDK and integrations](https://langfuse.com/docs)
