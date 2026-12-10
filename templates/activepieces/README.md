# Activepieces

Activepieces is an open-source automation builder: flows start from a trigger such as a webhook, a schedule or a new email, and run steps across hundreds of apps, with branches, loops, code and AI steps. This template runs it with PostgreSQL and Redis, and webhooks use your app's public address out of the box.

## What gets deployed

- **activepieces** (`ghcr.io/activepieces/activepieces:0.94.0`) exposed on port `80` with its `/api/v1/health` check. It runs the API, the web app and the flow worker in one service and needs no volume.
- **activepieces-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for flows, connections, run logs and files, wired over private networking.
- **activepieces-redis** (`redis:8`) for the job queue.
- **activepieces-postgres-data** and **activepieces-redis-data** persistent volumes.

The encryption key for app connections and the JWT secret are generated at install. Code steps run on Deno, Activepieces' default: they can call APIs and use npm packages, but don't get Activepieces' settings or secrets and write only to a temporary folder.

## First sign-in

Open your Activepieces address from the service in the Ployz dashboard and sign up. The first account owns the instance and becomes its platform admin, so do this right after your first deploy. Everyone else joins by invitation from **Platform Admin** → **Users** → **Invite**; without email set up, Activepieces shows the invite link for you to send.

## Install via CLI

```bash
ployz template install activepieces
ployz deploy
```

## Links

- [Activepieces](https://www.activepieces.com)
- [Documentation](https://www.activepieces.com/docs)
- [Source on GitHub](https://github.com/activepieces/activepieces)
