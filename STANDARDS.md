# Template standards

Every template follows these rules. `pnpm check` enforces the ones marked **Checked**; the rest are on you and your reviewer.

1. **Judge a template by the app's real first run.** Install it from the dashboard, deploy it, and open the app as a new user before you ship it.
   *Why:* Ghost's failing health check and Grafana's unreadable admin password both looked fine in the config and only showed up on a real deploy.

2. **Let the app onboard itself.** An app that opens on its own owner-setup form (n8n, Ghost) is fine. So is a default login that the app makes you change on first sign-in (Umami). Never generate an admin login the user can't see. **Checked:** an env var named like `ADMIN…PASS…` can't be a generated `secret()`.
   *Why:* Grafana's generated admin password was Sealed, so the dashboard couldn't show it, and newcomers were locked out of their own Grafana.

3. **Newcomers live in the dashboard.** No `firstSteps` entry, FAQ or README step may need the CLI (`ployz get`, `ployz exec`, `ployz service port-forward`). **Checked** in `meta.firstSteps`, `meta.faqs` and `README.md`.
   *Why:* the only way to read Grafana's password was `ployz exec … printenv`, which a dashboard user doesn't have.

4. **Every service has a health check, and it's the app's own.** If the app has a way to health-check, use it: an endpoint such as Grafana's `/api/health`, n8n's `/healthz` or Umami's `/api/heartbeat`, or a command such as `pg_isready`. The check should pass only once the app can serve requests, not just once a port opens. An HTTP check must get a 2xx over plain HTTP, because the probe doesn't follow redirects. **Checked:** `service()` requires a `healthcheck`.
   *Why:* Ghost's admin endpoint answered the plain-HTTP probe with a 301 to https, so every Ghost deploy failed.

5. **Pin each image to a major or minor track, never `:latest`.** `postgres:18`, `ghost:6-alpine`, `mysql:8.4` and a `@sha256:` digest are fine; `:latest`, a missing tag and a patch pin like `:13.0.2` are not. **Checked.**
   *Why:* a track picks up patch and security fixes on every deploy, while `:latest` can jump a major version, and Postgres and MySQL data doesn't survive a major upgrade.

6. **A published version never changes.** Any change to the spec bumps `version`. **Checked:** `pnpm check` compares each spec with `versions/<id>/<version>.json`.
   *Why:* the embedded and online n8n were both "version 1" while one ran `n8n:1` and the other `n8n:2`.

7. **Generate internal credentials with `secret()` or `hex()`.** Database passwords, encryption keys and app secrets are generated at install and never regenerated after it. **Checked:** an env var named like a password, secret, token or key can't be a literal (`*_FILE` paths are fine).
   *Why:* a literal password is the same on every install and public in this repo, and Postgres reads `POSTGRES_PASSWORD` only on its first start, so a new value would lock the app out of its own data.

8. **Wire services together through references, never hard-coded hosts.** Use `${{ service.VAR }}` (such as `${{ postgres.DATABASE_URL }}` or `${{ postgres.PLOYZ_PRIVATE_DOMAIN }}`), and `${{ PLOYZ_PUBLIC_DOMAIN }}` for public URLs. **Checked:** env can't name a `*.internal` host or another service's key as a host.
   *Why:* a service's live name gains a suffix such as `postgres-2` when the name is taken, so `postgres.internal` points at someone else's database, and the public domain changes when the user adds a custom domain.

9. **There is one catalog: this repo.** Nothing is embedded in Ployz; every install reads the catalog published from here.
   *Why:* Ployz's embedded copy of n8n drifted from the published one, and MCP installs only ever saw the embedded eight templates.

10. **Keep complex templates easy to spread across Servers.** When a multi-service template's app has the option, turn it on: object storage (S3) instead of local files, state in a database instead of on a volume, a shared cache or queue instead of an in-process one, and stateless app services.
    *Why:* a template that keeps its state in object storage and databases can scale out and move between Servers without volume moves.

11. **Reuse shared building blocks.** Use the helpers in `src/helpers.ts` (`postgres()`, `redis()`, `mysql()`, `mongodb()`) instead of writing your own database service. When a block is missing, such as memcached or an S3 store, add a helper or template once and reuse it; don't inline it. **Checked:** a Postgres, Redis, MySQL or MongoDB image must come from its helper.
    *Why:* scaling options and upgrades then land once and reach every template that uses the block.

12. **Public admin UIs use the Ployz login.** Give a public service `public.login` and the template `requires: ["login"]`. Leave the app's public endpoints open with `open` (Umami's `/api/send`, n8n's `/webhook/*`), or gate only the admin with `only` when the site itself is public (Ghost's `/ghost/`). When the app has a trusted-header mode, such as Grafana's auth proxy, send the user with `userHeader` and turn the app's own login off.
    *Why:* an admin UI on the open internet invites password guessing and unauthenticated exploits, and a header-SSO app then needs no first-run password at all.

## Templates that don't meet a rule yet

`pending` in [scripts/standards.ts](scripts/standards.ts) lists each violation that existed before its rule was checked, with the thread that fixes it. `pnpm check` prints them and fails on any other violation. It also fails once a listed violation is gone, so remove the entry in the same PR as the fix. Don't add entries: fix the template.
