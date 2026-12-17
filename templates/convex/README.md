# Convex

Convex is an open-source reactive backend: a document database, TypeScript server functions (queries, mutations and actions), file storage, scheduled functions, text and vector search and HTTP actions, which your app reaches through the Convex client. A query a page subscribes to updates live when its data changes. This template self-hosts Convex's official backend and dashboard images, on PostgreSQL and an S3 store.

## What gets deployed

- **convex** (`ghcr.io/convex/convex-backend`), public on port `3210`, with Convex's `/version` check. Its address is your deployment URL (`CONVEX_CLOUD_ORIGIN`): the client's websocket, the HTTP API and `npx convex deploy` all use it. It keeps nothing on disk.
- **site** (`caddy:2`), public on port `3211`. Its address is your HTTP actions URL (`CONVEX_SITE_ORIGIN`, `process.env.CONVEX_SITE_URL` in your functions); it forwards to the backend's HTTP actions port, since a Ployz service has one public address.
- **dashboard** (`ghcr.io/convex/convex-dashboard`), public on port `6791`, behind the Ployz login. It shows your data, functions, logs, files, schedules and settings.
- **admin-key**, private. It runs the backend image's own `generate_key` and hands the dashboard an admin key when the dashboard starts.
- **postgres**: PostgreSQL from the shared `postgres()` block, with the `convex_self_hosted` database and a generated password. Convex keeps its documents and indexes here.
- **s3**: SeaweedFS from the shared `seaweedfs()` block, private, with the five buckets Convex uses for uploaded files, search indexes, deployed code, snapshot exports and imports.

The backend's instance secret, which signs its admin keys, is generated at install and sealed. The backend and dashboard run the same Convex commit, as Convex asks.

## First run

1. Open the dashboard service's address and choose **Continue with Ployz**.
2. Convex's sign-in form opens with the deployment URL and admin key filled in. Choose the eye icon to show the admin key and copy it, then choose **Log In**.
3. In your Convex project, set `CONVEX_SELF_HOSTED_URL` to the convex service's address and `CONVEX_SELF_HOSTED_ADMIN_KEY` to the admin key in `.env.local`, then run `npx convex deploy`.
4. Point `ConvexReactClient` at the convex service's address. Your tables show under **Data** in the dashboard, and HTTP actions answer on the site service's address.

## The admin key

Convex's admin key is made from the instance secret by `generate_key` inside the backend image. Instead of asking you to run it in the container, the template runs it in the private admin-key service, and the dashboard fills it into Convex's sign-in form. The form then guards nothing, so the dashboard sits behind the Ployz login, which only members of your Ployz organization pass. The key isn't written to any log or variable. Services on your servers can reach the dashboard's and admin-key's private addresses without the Ployz login, so run only services you trust there.

Every key the dashboard shows stays valid until the instance secret changes. Changing `INSTANCE_SECRET` on the convex service invalidates all keys and anything the backend signed with it; restart the dashboard service afterwards so it fetches a new key.

## Storage

Documents live in PostgreSQL on the postgres service's volume; files, search indexes, exports and deployed code in the s3 service's volume. Convex serves files through its own address, so the S3 store stays private. Back up both volumes, or take a snapshot export with `npx convex export`.

## Links

- [Self-hosting Convex](https://github.com/get-convex/convex-backend/tree/main/self-hosted)
- [Convex documentation](https://docs.convex.dev)
- [Convex backend on GitHub](https://github.com/get-convex/convex-backend)
