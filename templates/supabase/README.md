# Supabase

Supabase is the open-source Firebase alternative: a Postgres database with user sign-up and sign-in, an instant REST API over your tables, realtime subscriptions, file storage and edge functions, all behind one API that the `supabase-js` client talks to. This template self-hosts it the way Supabase's official Docker Compose setup does, with every secret generated at install.

## What gets deployed

- **supabase** (`kong/kong:3.9`) on port `8000`, public: the API gateway your apps call. It routes `/rest/v1`, `/auth/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1` and `/pg` (service_role only). The database, Auth and Realtime APIs need the anon or service_role key. As upstream, Auth's email-link, OAuth callback and JWKS paths, files in public buckets and Edge Functions are reachable without one, so a function must check the caller itself. Its access log is off and its error log keeps only critical errors, because Realtime clients send their key in the query string and both logs would record it.
- **supabase-studio** (`supabase/studio`) on port `3000`, public behind the Ployz login: the Supabase dashboard. It keeps saved SQL snippets on a small volume.
- **supabase-db** (`supabase/postgres:17`) with Supabase's extensions, roles and schemas, on an 8 GB volume. It isn't reachable from the internet.
- **supabase-auth** (`supabase/gotrue`): sign-up, sign-in, sessions and JWTs.
- **supabase-rest** (`postgrest/postgrest`): the REST API over your `public` schema.
- **supabase-realtime** (`supabase/realtime`): Postgres changes, broadcast and presence over WebSockets.
- **supabase-storage** (`supabase/storage-api`) with **supabase-s3** (`chrislusf/seaweedfs`), the S3 store that holds uploaded files, and **supabase-imgproxy** for image resizing.
- **supabase-meta** (`supabase/postgres-meta`): the database API Studio uses.
- **supabase-functions** (`supabase/edge-runtime`): Deno edge functions from the `supabase-edge-functions` config.
- **supabase-supavisor** (`supabase/supavisor`): the Postgres connection pooler, on the private network.

Only Postgres, the S3 store and Studio's snippets keep volumes; the API services have none.

## Install

In the Ployz dashboard, choose **Create**, pick Supabase from the templates, then **Stage template** and **Deploy**. The only setting is **Site URL**, your app's address, which Auth uses for links in emails; you can change it later on supabase-auth as `GOTRUE_SITE_URL`. The first deploy sets up the database before the other services start, which takes a few minutes.

## First run

Open the address of supabase-studio and choose **Continue with Ployz**. Studio opens on the Default Project. Your API address is the address of the supabase service.

Choose **Connect** → **Server** in Studio for your keys: `SUPABASE_PUBLISHABLE_KEY` is the anon key, which you use with your API address in `supabase-js`, and `SUPABASE_SECRET_KEY` is the service_role key. Keep that one on your server: it bypasses Row Level Security.

## Keys and secrets

The database password, JWT secret and encryption keys are generated and sealed at install. The anon and service_role keys are JWTs signed with that JWT secret: supabase, supabase-studio and supabase-functions sign the same two keys from it when they start, so they never change between deploys. The newer `sb_publishable_` and `sb_secret_` keys aren't set up, because they need an ES256 signing key that Ployz can't generate yet.

## Email

No mail server is set up, so Auth confirms sign-ups right away and doesn't send confirmation, magic-link or password-reset emails. To send them, add `GOTRUE_SMTP_HOST`, `GOTRUE_SMTP_PORT`, `GOTRUE_SMTP_USER`, a Sealed `GOTRUE_SMTP_PASS` and `GOTRUE_SMTP_ADMIN_EMAIL` on supabase-auth, set `GOTRUE_MAILER_AUTOCONFIRM` to `false`, and deploy.

## Not included

Logflare and Vector, upstream's optional logs stack, aren't deployed: Vector collects logs from the host's Docker socket, which a Ployz service can't mount. Studio's log explorer is off; each service's **Logs** in Ployz has the same output.

## GraphQL

The `pg_graphql` extension is off on a new database, as on Supabase Cloud. Turn it on under **Database** → **Extensions** in Studio, and `/graphql/v1` answers.

## License

Supabase is open source under the [Apache 2.0 license](https://github.com/supabase/supabase/blob/master/LICENSE), included as `files/LICENSE`. The files under `files/` come from upstream's `docker/volumes` folder. This template changes three of them: `api/kong.yml` reaches the other services by their Ployz private addresses and drops its routes to Studio, `api/kong-entrypoint.sh` reads that file from its config folder, and `functions/hello/index.ts` answers without an API key so it can serve as the health check. `jwt.sh` is new.

## Links

- [Self-hosting Supabase with Docker](https://supabase.com/docs/guides/self-hosting/docker)
- [Supabase on GitHub](https://github.com/supabase/supabase)
