# Activepieces

Activepieces is an open-source automation builder: flows start from a trigger such as a webhook, a schedule or a new email, and run steps across hundreds of apps, with branches, loops, code and AI agents. This template runs it with PostgreSQL and Redis, and webhooks use your app's public address out of the box.

## What gets deployed

- **activepieces** (`ghcr.io/activepieces/activepieces:0.94.0`) exposed on port `80` with its `/api/v1/health` check. It runs the API, the web app and the flow worker in one service and keeps nothing on disk.
- **activepieces-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for flows, connections, run logs and files, wired over private networking.
- **activepieces-redis** (`redis:8`) for the job queue.
- **activepieces-postgres-data** and **activepieces-redis-data** persistent volumes.

The encryption key for app connections and the JWT secret are generated at install. Code steps run in V8 sandboxes (`SANDBOX_CODE_ONLY`), so they can't read the server's files or settings and can't install npm packages.

## First sign-in

Open your Activepieces address from the service in the Ployz dashboard and sign up. The first account owns the instance and becomes its platform admin, so do this right after your first deploy. Everyone else joins by invitation from **Invite** in the sidebar.

Activepieces' knowledge bases and semantic piece search need the pgvector extension, which this PostgreSQL doesn't include; Activepieces skips them and keeps everything else working.

## Install via CLI

```bash
ployz template install activepieces
ployz deploy
```

## Links

- [Activepieces](https://www.activepieces.com)
- [Documentation](https://www.activepieces.com/docs)
- [Source on GitHub](https://github.com/activepieces/activepieces)
