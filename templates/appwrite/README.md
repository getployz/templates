# Appwrite

[Appwrite](https://appwrite.io) is an open-source backend for web, mobile and Flutter apps: user auth, databases with tables and permissions, file storage with image previews, realtime subscriptions and email, SMS and push messaging, all behind one API with SDKs for every platform and managed from the Appwrite Console. This template self-hosts Appwrite 2.8 the way its official Docker Compose install does, with every secret generated at install.

## What gets deployed

- **appwrite** (`caddy:2`) on port `8080`, public: the gateway. It sends `/v1/realtime` to the realtime server, `/v1` and `/.well-known` to the API, and everything else to the Console, as Appwrite's own Traefik does, so the Console and the API share one address.
- **appwrite-api** (`appwrite/appwrite:2.8`): the REST and GraphQL API. It creates and migrates Appwrite's tables when it starts.
- **appwrite-console** (`appwrite/new`): the Appwrite Console, on the release Appwrite 2.8.0 ships with.
- **appwrite-realtime**: realtime subscriptions over WebSockets.
- **appwrite-worker**: every background queue in one process (webhooks, deletes, databases, messaging, migrations, usage stats and the rest), Appwrite's recommended combined topology.
- **appwrite-scheduler**, **appwrite-maintenance** and **appwrite-interval**: scheduled messages, cleanups and retention.
- **appwrite-mails** (`appwrite/appwrite:2.8-worker-mails`): sends emails from the mail queue. Its image is a single binary with no shell or port, so it has no health check.
- **appwrite-geo** (`appwrite/geo`) and **appwrite-exiftool** (`ghcr.io/appwrite/exiftool`): IP locations for sessions and logs, and metadata stripping for uploaded files.
- **appwrite-mariadb** (`mariadb:10.11`, the line Appwrite ships and tests), **appwrite-redis** (cache, queues and realtime pub/sub), **appwrite-clickhouse** (usage stats) and **appwrite-s3** (SeaweedFS, where uploaded files go), each on the private network with its own volume.

The Appwrite services keep no volumes, so they can move between servers.

## Install

In the Ployz dashboard, choose **Create**, pick Appwrite from the templates, then **Stage template** and **Deploy**. The SMTP fields are optional; leave them empty to set up email later. The first deploy creates Appwrite's tables before the other services start.

## First run

Open the address of the appwrite service and choose **Sign up**. The first account you create owns the Console, and Appwrite then closes Console sign-up to everyone else (`_APP_CONSOLE_WHITELIST_ROOT`); invite teammates from your organization. Create a project, add your app as a platform, and point an Appwrite SDK at `https://<your address>/v1` with the project ID.

Appwrite keeps its own accounts, so there's no Ployz login in front of it.

## Secrets

The encryption key for stored secrets (`_APP_OPENSSL_KEY_V1`), the executor and notification secrets, and the database, Redis, ClickHouse, S3 and geo passwords are generated and sealed at install. Keep `_APP_OPENSSL_KEY_V1` on the api service: Appwrite encrypts provider secrets and other sensitive values with it.

## Email

Set the SMTP fields at install. To add them later, set `_APP_SMTP_HOST`, `_APP_SMTP_PORT`, `_APP_SMTP_USERNAME`, a Sealed `_APP_SMTP_PASSWORD` and `_APP_SYSTEM_EMAIL_ADDRESS` on each of appwrite-api, appwrite-worker and appwrite-mails, then deploy. For a server on port 465, set `_APP_SMTP_SECURE` to `ssl`. Without SMTP, Appwrite refuses to send email rather than writing it to its logs.

## Not included

- **Functions and Sites**: Appwrite's executor and orchestrator start a container for each build and function through the host's Docker socket, which a Ployz service can't mount. The Console still lists them, but deployments won't build.
- **MQTT** for IoT clients: it needs raw TCP ports, and Ployz routes HTTP.
- The optional AI code-review (`appwrite/hansi`), embedding and AutoGravity containers.

## Links

- [Appwrite docs](https://appwrite.io/docs)
- [Self-hosting Appwrite](https://appwrite.io/docs/advanced/self-hosting)
- [Source on GitHub](https://github.com/appwrite/appwrite)
