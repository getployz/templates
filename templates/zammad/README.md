# Zammad

Zammad is an open-source helpdesk and ticketing system: email, web forms, chat, phone, Telegram, WhatsApp and other channels become tickets your team works in one place, with SLAs, macros, triggers, a knowledge base, a customer portal and reports. This template runs it with PostgreSQL, Redis, Memcached and S3 storage, and optionally Elasticsearch.

## What gets deployed

- **zammad** (`ghcr.io/zammad/zammad`, nginx) on port `8080`, public. It serves Zammad's assets and passes requests to the Rails server and the websocket server. Its check is the home page through nginx.
- **zammad-railsserver** runs Zammad's Rails app on port `3000`, with that page as its check. Each deploy first runs Zammad's own setup (`zammad-init`), which creates or migrates the database and syncs translations, and switches a fresh install's attachments to the S3 store.
- **zammad-websocket** runs Zammad's websocket server for live updates in the browser. Its check makes a WebSocket handshake.
- **zammad-scheduler** runs Zammad's background worker: email fetching, notifications, escalations and scheduled jobs. Zammad stops it if any of its workers dies, so its check is that the worker process is running.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for tickets, users and settings, with `max_connections` raised to 200 as Zammad advises.
- **redis** (`redis:8`) for websocket sessions and background jobs, and **memcached** for Zammad's cache.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with a `zammad` bucket for attachments. Zammad reads files from it itself, so it has no public address.
- **elasticsearch** (`elasticsearch:9.5`), only in the **With Elasticsearch** variant, for full-text search and reporting. It runs with security on and a generated password, on the private network.

None of the four Zammad services keeps a volume.

## Install

In the Ployz dashboard, choose **Create**, pick Zammad from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. Pick **With Elasticsearch** under **Customize** for full-text search; it needs a server with 8 GB of memory. The first deploy creates the database before Zammad starts, which takes about five minutes.

## First sign-in

Open your Zammad address from the zammad service in the Ployz dashboard and choose **Set up a new system**. Create the administrator account; Zammad asks for a password of at least 10 characters with 2 lowercase letters, 2 uppercase letters and a digit. The first person to fill it in becomes the admin, so do it right after the deploy. Then name your organization, set up email notifications and connect a channel, or skip those steps for now.

Zammad keeps its own accounts, so there's no Ployz login in front of it. Customers can create their own account from the sign-in page and see only their own tickets; turn that off under **Settings** → **Security** → **Base** → **New User Accounts**.

## Email

Zammad sends notifications and password resets through the notification sender you set in the first-run wizard. If you skipped it, a reset request fails and zammad-scheduler logs the error, without the reset link. Set it under **Settings** → **Channels** → **Email** → **Accounts** → **Notification Sender**.

## License

Zammad is open source under the [GNU AGPL-3.0](https://github.com/zammad/zammad/blob/develop/LICENSE). Elasticsearch, in the **With Elasticsearch** variant, is available under the AGPL-3.0, SSPL or Elastic License.

## Links

- [Zammad documentation](https://docs.zammad.org)
- [Zammad on GitHub](https://github.com/zammad/zammad)
- [Zammad's Docker Compose stack](https://github.com/zammad/zammad-docker-compose)
