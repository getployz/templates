# Arize Phoenix

Arize Phoenix traces your LLM app over OpenTelemetry and lets you evaluate it: every LLM call, tool call and retrieval with its inputs, outputs, tokens and latency, plus datasets, experiments, LLM-as-a-judge evals, prompt versions and a prompt playground. This template runs Phoenix on PostgreSQL with Phoenix's own accounts on.

Phoenix is source-available under the Elastic License 2.0: free to self-host and change, but not to offer as a hosted service.

## What gets deployed

- **phoenix** (`arizephoenix/phoenix:23`) on port `6006`, with the `/healthz` health check. The same address serves the UI and takes traces over OTLP/HTTP at `/v1/traces`; OTLP over gRPC is on port `4317` of its private address.
- **phoenix-postgres**, PostgreSQL for traces, datasets, prompts, users and provider keys.
- **phoenix-postgres-data** volume.

## Install

In the Ployz dashboard, choose **Create**, pick Arize Phoenix from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open the address on the phoenix service and sign in with `admin@localhost` and `admin`. Phoenix makes this account set a new password first, then you sign in again with it, so do this as soon as the deploy finishes. Phoenix keeps its own accounts, so there's no Ployz login in front of it.

Email isn't set up, so Phoenix sends no invites or password-reset emails and hides **Forgot password**. Admins add users with a password under **Settings** → **Users** and can reset theirs there. To turn on email, set `PHOENIX_SMTP_HOSTNAME`, `PHOENIX_SMTP_PORT`, `PHOENIX_SMTP_USERNAME`, `PHOENIX_SMTP_PASSWORD` and `PHOENIX_SMTP_MAIL_FROM` on the phoenix service.

## Sending traces

Create a System Key under **Settings** → **API Keys**, then in your app set `PHOENIX_COLLECTOR_ENDPOINT` to your Phoenix address and `PHOENIX_API_KEY` to the key, and register Phoenix's OpenTelemetry setup (`arize-phoenix-otel` in Python, `@arizeai/phoenix-otel` in TypeScript) with the OpenInference instrumentation for your LLM library. Any OpenTelemetry exporter can also send to `https://<your phoenix address>/v1/traces` with `Authorization: Bearer <key>`.

## Upstream

- [Phoenix documentation](https://arize.com/docs/phoenix)
- [Self-hosting Phoenix](https://arize.com/docs/phoenix/self-hosting)
- [Arize-ai/phoenix on GitHub](https://github.com/Arize-ai/phoenix)
