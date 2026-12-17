# Template standards

Every template follows these rules. **Checked** marks what `pnpm check` (or `tsc`, which it runs) enforces, and **Ployz checks** marks what `pnpm install-check` gets from ployz's own validator and planner. The rest are on you and your reviewer. [CONTRIBUTING.md](CONTRIBUTING.md) walks through writing one.

1. **Judge a template by the app's real first run.** Install it from the dashboard, deploy it, and open the app as a new user before you ship it, then set `meta.verified` to that day. **Checked:** every template has `meta.verified`.
   *Why:* Ghost's failing health check and Grafana's unreadable admin password both looked fine in the config and only showed up on a real deploy. ployz.dev hides a template page without a `verified` date from search, and eleven pages sat hidden before this was checked.

2. **Let the app onboard itself.** An app that opens on its own owner-setup form (n8n, Ghost) is fine. So is a default login that the app makes you change on first sign-in (Umami). Never generate an admin login the user can't see. **Checked:** an env var named like `ADMIN…PASS…` can't be a generated `secret()`.
   *Why:* Grafana's generated admin password was Sealed, so the dashboard couldn't show it, and newcomers were locked out of their own Grafana.

3. **Newcomers live in the dashboard.** No `firstSteps` entry, FAQ or README step may need the CLI (`ployz get`, `ployz exec`, `ployz service port-forward`). **Checked** in `meta.firstSteps`, `meta.faqs` and `README.md`.
   *Why:* the only way to read Grafana's password was `ployz exec … printenv`, which a dashboard user doesn't have.

4. **Every service has a health check, and it's the app's own.** Use the app's health endpoint or client: Grafana's `/api/health`, n8n's `/healthz`, Umami's `/api/heartbeat`, ClickHouse's `/ping`, `pg_isready`, `redis-cli ping`. It should pass only once the app serves requests. An HTTP check needs a 2xx over plain HTTP, because the probe doesn't follow redirects. **Checked:** `service()` requires a `healthcheck`, and a check that only opens a port (`nc -z`, `/dev/tcp`) fails.
   *Why:* Ghost's admin endpoint answered the plain-HTTP probe with a 301 to https, so every Ghost deploy failed. An open port says nothing about readiness, and dependents wait on this check before they start.

5. **Pin each image to a major or minor track.** `postgres:18`, `ghost:6-alpine`, `clickhouse/clickhouse-server:26.8` and Metabase's `v0.65.x` are fine; `:latest`, no tag, a patch pin like `:13.0.2` and a `@sha256:` digest are not. A publisher that tags only full versions goes in `onlyFullVersions` in [scripts/standards.ts](scripts/standards.ts) with why (Apache Kafka, NocoDB). A stateless app whose publisher builds nothing but `:latest` goes in `onlyLatest` with why (Excalidraw); never a data store. **Checked.**
   *Why:* a track picks up patch and security fixes on every deploy, while `:latest` can jump a major version, and Postgres and MySQL data doesn't survive a major upgrade. A digest or patch pin never gets a fix.

   **A data store runs a line upstream supports, and defaults to its longest-supported one.** [src/tracks.ts](src/tracks.ts) lists each engine's lines (PostgreSQL, MySQL, MongoDB, Redis, Valkey) with the day upstream stops fixing each, the default first. Only lines with a published end-of-support date go in, so the default is an LTS or long-supported major, never an innovation, rapid or preview line such as MySQL 26.x. The engine's template offers every listed line as a variant through `trackVariants()`, and its helper takes one as `version`. An app template calls the helper's default unless the app needs another line, and says why next to the call. **Checked:** a line past its end of support (against the day `pnpm check` runs), a default that isn't the line supported longest, an image of a listed engine on a tag that isn't listed, and an engine template whose variants aren't its lines all fail.
   *Why:* `mysql:9` followed MySQL's Innovation releases, each fixed for about three months, until 9.7 happened to become an LTS line. A new install should start on the line that will get fixes longest, and an old line should leave the catalog the day upstream drops it.

6. **A published version never changes.** Any change to the spec bumps `version`. **Checked:** `pnpm check` compares each spec with `versions/<id>/<version>.json`.
   *Why:* the embedded and online n8n were both "version 1" while one ran `n8n:1` and the other `n8n:2`.

7. **Generate every credential and key at install.** `secret(len, charset)`, `hex(bytes)` or `base64(bytes)` for random values, and `keypair(publicVar)` for an Ed25519 keypair whose public half other services read as `${{ service.publicVar }}`. Each must be a variable's whole value. Never ask the user to run a tool and paste a key in. **Checked:** an env var named like a password, secret, token or key can't be a literal (`*_FILE` and `*_PATH` paths are fine).
   *Why:* a literal is the same on every install and public in this repo. A generated value is made once per install and never regenerated, so Postgres keeps the password it read on its first start, and two Kafka installs never share a cluster ID.

8. **Wire services together through references.** Read a helper's exports as `db.env.DATABASE_URL`, which is `${{ postgres.DATABASE_URL }}`; any other service's variable as `ref("svc", "VAR")`; hosts as `${{ svc.PLOYZ_PRIVATE_DOMAIN }}`; and public URLs as `https://${{ PLOYZ_PUBLIC_DOMAIN }}`. **Checked:** env can't name a `*.internal` host or another service's key as a host, and `tsc` refuses an export name a helper doesn't have. **Ployz checks** that every reference resolves.
   *Why:* a service's live name gains a suffix such as `postgres-2` when the name is taken, so `postgres.internal` points at someone else's database, and the public domain changes when the user adds a custom domain.

9. **There is one catalog: this repo.** Nothing is embedded in Ployz; the dashboard, CLI and MCP all read the catalog published from here.
   *Why:* Ployz's embedded copy of n8n drifted from the published one, and MCP installs only ever saw the embedded eight templates.

10. **Keep complex templates easy to spread across Servers.** When the app has the option, turn it on: files in S3 (`seaweedfs()`) instead of on a volume, state in a database, a shared cache or queue (`redis()`, `memcached()`, `kafka()`) instead of an in-process one, and app services with no volume. Order startup with `after` when a service needs one it doesn't reference.
    *Why:* a service with no volume can run more than one replica and move between Servers without a volume move. A volume pins its service to one writer.

11. **Reuse shared building blocks.** Use the helpers in [src/helpers.ts](src/helpers.ts) (`postgres()`, `mysql()`, `mongodb()`, `redis()`, `valkey()`, `memcached()`, `clickhouse()`, `kafka()`, `rabbitmq()`, `seaweedfs()`, `meilisearch()`, `temporal()`) instead of writing your own. When a block is missing, add a helper once, to this standard, and reuse it. **Checked:** an image a helper runs must come from that helper.
    *Why:* scaling options and upgrades then land once and reach every template that uses the block.

12. **Use the Ployz login only where it replaces the app's accounts.** Give a public service `public.login` only when people then have no app account to sign in to: either the app signs them in from the Ployz user (`userHeader`, with the app's own login turned off, such as Grafana's auth proxy reading `X-WEBAUTH-USER`), or the template switches the app's own auth off and says how in `appAuthOff`. An app that keeps its own login, such as Umami, n8n or Ghost, gets no Ployz login. When the app supports both, pick the better first run for the template; a version with the Ployz login keeps the same service keys as one without, so the two can sit side by side.
    **Checked:** `tsc` refuses a `service()` whose `public.login` has neither `userHeader` nor `appAuthOff`. **Ployz checks** the paths and header.
    *Why:* a gate in front of an app that keeps its own accounts makes people sign in twice and hides the app's own first run behind a challenge. Ployz strips a visitor's copy of the user header, but any service on your Servers, in any project, can reach the app's private address and send it, so a header-SSO app trusts everything you run on those Servers.

13. **A start command doesn't run in a shell.** A string is split into arguments, never run by a shell. Ployz passes the command to the image's entrypoint as its arguments, as Docker does, unless you set `replaceEntrypoint: true`. `$VAR`, `&`, `&&`, pipes and redirects don't work, so wrap such a command in `sh -c '…'`, with `replaceEntrypoint: true` when the entrypoint doesn't run its arguments as a command (Ollama's runs `ollama <args>`). Pre-deploy and health-check strings run in `/bin/sh`, so on an image with no shell, write them as a list of arguments. **Checked** for start commands.
    *Why:* a split command stops at the first `;`, `&` or `|` and drops the rest without an error. Ollama's `sh -c …` ran as `ollama sh -c …` and failed its first real deploy, and SeaweedFS's `weed mini …` ran as `weed weed mini …` and exited.

14. **`requires` lists exactly the features the template uses:** `login`, `limits`, `domains`, `repository`, `uuid` (a `${{ uuid() }}` value), `healthcheck_port` (an HTTP health check with its own `port`) and `long_healthcheck` (a `timeoutSeconds` over 300). **Checked** both ways, and **Ployz checks** that nothing used is missing.
    *Why:* a Ployz without the feature hides the template instead of installing it wrong, so a missing entry installs an admin UI in public, and an extra one hides the template for no reason.

15. **Give the first run in `meta.firstSteps`.** Where the address is (on the service in the dashboard), **Continue with Ployz** when there's a Ployz login, the app's own first-run step (its owner form or default login), then the first useful thing to do. **Checked:** a template with a public service has `firstSteps`, and one with a login names **Continue with Ployz**.
    *Why:* the template's page on ployz.dev shows them as "After you deploy", to someone who has never seen the app, and they're the material for first-run hints in Ployz.

16. **Variants share their members.** When a template has variants (`variants()` in [src/helpers.ts](src/helpers.ts)), a service, env var, volume, config or input that two variants both have keeps the same key and kind in each: the same image or repository, the same generator for a generated value, the same mounts for a volume, the same files for a config, the same input kind. They differ only in settings such as replicas, or by adding members. **Checked.**
    *Why:* an install records its variant, and moving it to another variant later is the difference of the two specs. A renamed or regenerated member would drop data or a key instead of adding a worker.
    The variants of a data-store template (rule 5) are the exception to "differ only in settings": each runs a different upstream line, so its volume holds data in that line's format. Moving an install between them isn't a settings change. A newer line may upgrade the data in place (MySQL, MongoDB one major at a time, Redis) or refuse it until `pg_upgrade` (PostgreSQL), and an older line can't read it at all. Only dump and restore moves one safely.

17. **No installed name repeats the template id.** Ployz names what it installs after the template: the main service (the one whose key is the id, else the first) becomes `<id>`, and every other service, volume and config becomes `<id>-<key>`. It drops a leading `<main service key>-` from a volume or config key in a template with more than one service, and turns `<service key>-data` into `<id>-data` for the volume of a single-service template, but nothing else. So name a single-service template's config `settings`, not `node-red-settings`. **Checked** for services, volumes and configs.
    *Why:* Node-RED's `config("node-red-settings")` installed as `node-red-node-red-settings`.

## Templates that don't meet a rule yet

`pending` in [scripts/standards.ts](scripts/standards.ts) lists each violation that existed before its rule was checked, with the thread that fixes it. `pnpm check` prints them and fails on any other violation. It also fails once a listed violation is gone, so remove the entry in the same PR as the fix. Don't add entries: fix the template.
