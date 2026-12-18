# 9Router

[9Router](https://github.com/decolua/9router) is an open-source AI gateway for coding tools. Claude Code, Codex, Cursor, Cline, OpenClaw and any OpenAI SDK call one OpenAI- and Anthropic-compatible endpoint with a 9Router key, and 9Router routes each request to the provider you connected, translates between API formats, falls back to the next model in a combo, and tracks tokens and cost.

## Provider terms are your responsibility

9Router is often pitched as a way to get "free" Claude or GPT by pooling subscription and free-tier accounts and sharing them between people or tools. Many providers forbid that: sharing an account, using a subscription outside the provider's own apps, or rotating several accounts to get past limits can break their terms and get the accounts suspended. Read each provider's terms before you connect an account. Ployz only runs the software; which accounts you connect and how you use them is up to you.

## What it deploys

- **9router** (`decolua/9router`) on port `20128`: the dashboard and the API (`/v1`), with the `/api/health` health check. Its SQLite database, with providers, keys, combos and usage history, and the copy it takes before each database upgrade live on the **9router-data** volume.

The template generates the keys that sign dashboard sessions and 9Router API keys, so they're unique to your install and never change.

## Inputs

- **Dashboard password**: the password for the 9Router dashboard. 9Router refuses its built-in default password from anywhere but the machine it runs on, so the template sets yours.

## Who can open it

Anyone with the address reaches 9Router's sign-in page, and the API answers requests from outside the server only with a valid 9Router key. There's no Ployz login in front of it, because your coding tools call the API directly.

## First run

1. Open the address on the **9router** service and sign in with your dashboard password. The sign-in page still mentions the default password `123456`, and **Endpoint & Key** asks you to change the default dashboard password before turning on the tunnel, because 9Router only counts a password set in its own settings. Ignore both: `123456` doesn't work, and yours does.
2. Go to **Providers** and connect one: pick a provider and add your API key, or choose **Add OpenAI Compatible** for any other endpoint, then **Add API Key** on it.
3. On **Endpoint & Key**, copy the **Default Key** or create one per tool.
4. Set your tool's base URL to your 9Router address followed by `/v1`, its API key to the 9Router key, and its model to a name 9Router lists. **CLI Tools** shows the settings for each supported tool.

If you change the dashboard password in 9Router under **Settings** > **Security**, the new one replaces the install password for good, and a forgotten one can only be reset from a shell on the server. To change it from Ployz instead, set a new `INITIAL_PASSWORD` on the 9router service's Variables and deploy, without changing it in 9Router.

The dashboard's pages load a Google Analytics tag that reports page views to the 9Router project; no setting turns it off, and API calls aren't part of it.

The **Tunnel** and **Tailscale** buttons are for 9Router on a laptop. Your install already has a public HTTPS address, and 9Router only starts them from the machine it runs on.

## Links

- [Docker guide](https://github.com/decolua/9router/blob/master/DOCKER.md)
- [GitHub](https://github.com/decolua/9router)
