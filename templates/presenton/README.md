# Presenton

[Presenton](https://github.com/presenton/presenton) is an open-source AI presentation generator. Give it a prompt or a document, and it drafts an outline, builds an editable slide deck from one of its designs, and exports it as PowerPoint or PDF. It works with the AI provider you choose.

## What it deploys

- **presenton** (`ghcr.io/presenton/presenton`, release 0.9.13-beta) on port `80`: the web app, its API and MCP server, and a headless Chromium for exports. Its **presenton-data** volume at `/app_data` holds uploads, exported files, custom templates and fonts, and Presenton's settings file with the provider keys and the session-signing key.
- **postgres** (PostgreSQL) for accounts, presentations and slides.

There are no install inputs. You choose the AI provider in Presenton's own setup after deploying.

## First run

1. Open the address on the **presenton** service. Presenton opens on **Create your admin login**; create it right away, since the first person to open the address becomes the admin. Then sign in.
2. Set up a text provider under **AI Providers** (OpenAI, Anthropic, Google, OpenRouter, **Custom** for any OpenAI-compatible API, and more), then an image provider and web search, or turn either off.
3. Choose **My First Presentation**, describe your deck, pick a design, check the outline and choose **Continue**.
4. Edit the slides and choose **Export** for PPTX or PDF.

Presenton has no email: the admin adds people and resets their passwords in **Admin → Users**. **Sign in with ChatGPT** doesn't work on a server, because its sign-in finishes on port 1455 of the computer Presenton runs on; use an API key instead.

The template turns off Presenton's anonymous usage tracking (`DISABLE_ANONYMOUS_TRACKING=true`). Set `PRESENTON_COMMUNITY_ENABLED=false` on the presenton service to hide the Community gallery, which loads shared designs from Presenton's servers.

Presenton publishes only beta releases. Back up both the presenton-data volume and the PostgreSQL service.

## Links

- [Documentation](https://docs.presenton.ai)
- [Configuration](https://github.com/presenton/presenton#%EF%B8%8F-deployment-configurations)
- [GitHub](https://github.com/presenton/presenton)
