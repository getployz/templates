# Windmill

Windmill turns Python, TypeScript, Go, Bash and SQL scripts into webhooks, schedules, flows and internal apps. This template runs the Community Edition with its workers and code completion on PostgreSQL.

## What gets deployed

- **windmill** (`caddy:2`), the public address on port `8080`. It sends the editor's code-completion websockets (`/ws/*`) to **lsp** and everything else to **server**, as upstream's own Caddy does.
- **server** (`ghcr.io/windmill-labs/windmill:1.911`, `MODE=server`): the API and web app. It runs the database migrations, and on the first start replaces the default `admin@windmill.dev` / `changeme` superadmin with the admin you enter at install. Its health check passes only once that's done.
- **worker** (same image, worker group `default`): runs scripts, flows and dependency installs. Raise its replicas to run more jobs at once.
- **native** (same image, worker group `native`): runs light in-process jobs such as SQL queries, GraphQL and native TypeScript.
- **lsp** (`ghcr.io/windmill-labs/windmill-extra:1.911`): the language servers behind the editor's completion and type hints. Multiplayer and the debugger are off.
- **postgres** (`postgres()`): every script, flow, app, job, log and setting, on the **windmill-postgres-data** volume.

The server and workers keep nothing on disk, so they can run on any Server. Workers run scripts inside their own containers with no Docker socket.

## Inputs

- `ADMIN_EMAIL`: the superadmin's email. It doesn't need to receive mail.
- `ADMIN_PASSWORD` (secret): the superadmin's password, at least 12 characters. Windmill reads it only on the first start; change your password later in Windmill under **Settings** → your email → **Profile**.

## First sign-in

Open the address shown on the **windmill** service in the Ployz dashboard and sign in with your admin email and password, then create a workspace. `admin@windmill.dev` / `changeme` no longer works.

## Email

Windmill sends no email until you add an SMTP server under **Settings** → **Instance settings** → **SMTP**.

## Links

- [Windmill docs](https://www.windmill.dev/docs/intro)
- [Self-hosting Windmill](https://www.windmill.dev/docs/advanced/self_host)
- [Source](https://github.com/windmill-labs/windmill)
