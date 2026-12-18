# Paperclip

Paperclip runs a team of AI agents like a company: each agent has a role on an org chart, a monthly budget and its own tasks, and works in its own runtime, such as Claude Code, Codex, Gemini CLI or OpenCode. This template self-hosts Paperclip on your own server with PostgreSQL, so your agents keep working while your laptop is off.

## What gets deployed

- **paperclip** (`ghcr.io/paperclipai/paperclip:2026.1214`, the official image) on port `3100`, with `/api/ready` as its health check. The image ships the Claude Code, Codex and OpenCode CLIs that agents run in. It's large, about 17 GB, so the first deploy takes a few minutes to pull it.
- **paperclip-data** volume (10 GB) mounted at `/paperclip`: agent workspaces and git checkouts, CLI sign-ins, uploaded files, Paperclip's instance config and its hourly database backups.
- **postgres** (PostgreSQL, from the shared `postgres()` block) holding companies, agents, tasks, comments and run history.

Paperclip runs in its `authenticated` mode with `private` exposure, which lets the first account claim the instance from the browser, and with sign-in rate limiting turned on. The template generates its session secret, agent token secret, secrets master key and tool-approval signing key at install.

The official image's Claude and Codex runners fail Paperclip's own install check because of how the image lays out its packages ([paperclipai/paperclip#18557](https://github.com/paperclipai/paperclip/issues/18557)). The template sets `PAPERCLIP_ACPX_PROVIDER_PACKAGE_ROOT` and `PAPERCLIP_ACPX_PROVIDER_PACKAGE_MANIFEST` to the image's own provider pack, the workaround from that issue, so new agents pass setup.

## First run

1. Open your Paperclip address from the service in the Ployz dashboard and choose **Sign in / Create account**, then **Create one**.
2. Choose **Claim this instance**. The first account that claims it becomes the instance admin, so claim it right after the deploy.
3. Name your organization and your first agent, then connect a model: a Claude or ChatGPT subscription, an API key, or **Use a custom gateway** with an https address.
4. Choose **Get started**, then **New task**: describe the work and assign it to your agent. It picks the task up and posts its result on the task.

## Accounts and sign-up

Anyone who reaches the address can create an account, but an account without an organization invite sees only a "No organization access" page and can't create organizations or agents. Invite people from your organization's settings. To close sign-up once your team is in, add the variable `PAPERCLIP_AUTH_DISABLE_SIGN_UP` with the value `true` on the **paperclip** service and deploy.

Paperclip sends no email, so there are no password-reset mails or tokens in its logs.

## Models

- **Subscriptions:** sign in with a Claude or ChatGPT subscription from the browser when you connect a model. The sign-in is kept on the volume.
- **API keys:** Paperclip checks the key with the provider and stores it encrypted with the generated secrets master key.
- **Gateways:** **Use a custom gateway** takes an https address, such as OpenRouter or the LiteLLM template on a public domain. Paperclip refuses plain-http addresses other than localhost, so a private `http://litellm:4000` address doesn't work.

## Upstream

- Website: https://paperclip.ing
- Docs: https://docs.paperclip.ing
- Source: https://github.com/paperclipai/paperclip (MIT)
