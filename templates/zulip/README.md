# Zulip

Zulip is open-source team chat with channels, direct messages, search, file sharing and apps for the web, desktop, iOS and Android. Every message in a channel belongs to a topic, so conversations run side by side without mixing, and people catch up one topic at a time.

## What gets deployed

- **zulip** (`ghcr.io/zulip/zulip-server:13.5-0`), Zulip's official Docker image, serving HTTP on port `80`, public, with Zulip's own `/health` check (it checks the database, Redis, RabbitMQ and memcached). Its pre-deploy step configures Zulip, migrates the database and, on the first deploy, creates your organization and your owner account from the install inputs.
- **postgres**: PostgreSQL from the shared `postgres()` block, with a `zulip` user, the `C.UTF-8` locale Zulip asks for and a generated password.
- **redis**: Redis from the shared `redis()` block, for rate limits and caches.
- **memcached**: memcached from the shared `memcached()` block, for Zulip's main cache.
- **rabbitmq**: RabbitMQ from the shared `rabbitmq()` block, for Zulip's work queues.
- **zulip-data** volume (10 GB) at `/data`: files shared in messages, avatars, logos and custom emoji.

Zulip's S3 backend isn't used: Zulip only talks to S3 over `https://` and proxies every download through its own nginx over https, and the shared S3 store in a template is reachable over plain HTTP on the private network. Files stay on the volume, as in Zulip's default install. Zulip's secret key and its other keys are generated at install as `SECRETS_*` variables, kept by Ployz rather than on the volume. Zulip's own nightly database dump is off, since it would keep a copy of the database on the data volume each night and never delete one; Ployz snapshots the postgres and data volumes instead.

Zulip publishes only full `X.Y-N` release tags such as `13.5-0`, plus `latest` and `main`, so the template pins one and moves to new releases in template updates.

Zulip trusts the visitor address and `https` that Ployz's proxy passes on only from Ployz's private network (`LOADBALANCER_IPS=10.210.0.0/16,fdcd::/16`). A cluster enrolled on another private network needs its range added to `LOADBALANCER_IPS` on the zulip service.

## Install inputs

- **Organization name**: your team's name, which you can change in Zulip later.
- **Your name**, **Your email** and **Your password**: the template creates you as the organization's owner, and you sign in with that email and password. The password is sealed in your browser; change it later in Zulip under **Personal settings** → **Account & privacy**. The template creates the organization only once, so changing these inputs later does nothing.

## First run

1. Open your Zulip address, shown on the zulip service in the Ployz dashboard, and sign in with your email and password.
2. Send a message in **#general** under a topic of your choice.
3. Choose **Invite to organization** → **Invitation link** → **Create link** and send it to your team.

## Logins

Zulip keeps its own accounts, and its desktop and mobile apps sign in to the same address, so there's no Ployz login in front of it. Only invited people can join unless you change **Organization permissions**.

## Email

The template doesn't set up email, so Zulip sends no invitations, password resets or notifications and drops outgoing mail without logging it. Invite links you copy yourself work. To send mail, add `SETTING_EMAIL_HOST`, `SETTING_EMAIL_HOST_USER`, `SETTING_EMAIL_PORT=587`, `SETTING_EMAIL_USE_TLS=True`, `SETTING_NOREPLY_EMAIL_ADDRESS` and a Sealed `SECRETS_email_password` to the zulip service and deploy.

## What isn't included

- **Incoming email.** Zulip's email gateway listens for SMTP on port 25, and Ployz only routes HTTPS to a service.
- **Mobile push notifications**, which need you to register the server with Zulip's push service from a shell.
- **Zulip's PostgreSQL dictionaries.** The template uses the shared PostgreSQL image, so search stems English with PostgreSQL's built-in rules.

## Links

- [Zulip's production documentation](https://zulip.readthedocs.io/en/stable/production/index.html)
- [Zulip's Docker documentation](https://zulip.readthedocs.io/projects/docker/)
- [Zulip on GitHub](https://github.com/zulip/zulip)
