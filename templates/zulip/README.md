# Zulip

Zulip is open-source team chat with channels, direct messages, search, file sharing and apps for the web, desktop, iOS and Android. Every message in a channel belongs to a topic, so conversations run side by side without mixing, and people catch up one topic at a time.

## What gets deployed

- **zulip** (`ghcr.io/zulip/zulip-server:13.5-0`), Zulip's official Docker image, serving HTTP on port `80`, public, with Zulip's own `/health` check (it checks the database, Redis and RabbitMQ). Its pre-deploy step configures Zulip, migrates the database and, on the first deploy, creates your organization and your owner account from the install inputs.
- **postgres**: PostgreSQL from the shared `postgres()` block, with a `zulip` user, the `C.UTF-8` locale Zulip asks for and a generated password.
- **redis**: Redis from the shared `redis()` block, for rate limits and caches.
- **memcached**: memcached from the shared `memcached()` block, for Zulip's main cache.
- **rabbitmq**: RabbitMQ from the shared `rabbitmq()` block, for Zulip's work queues.
- **s3**: SeaweedFS from the shared `seaweedfs()` block, with the private `zulip-uploads` bucket for files shared in messages and the `zulip-avatars` bucket for avatars, logos and custom emoji, which anyone may read. The s3 service has its own public address so browsers can load avatars from it.

The zulip service keeps no volume. Zulip's secret key and its other keys are generated at install as `SECRETS_*` variables, so a redeploy keeps everyone signed in. Zulip's own nightly database backup is off, since it would write to the container; back up the postgres volume instead.

Zulip publishes only fully pinned image tags such as `13.5-0`, so the template pins one and moves to new releases in template updates.

## Install inputs

- **Organization name**: your team's name, which you can change in Zulip later.
- **Your name**, **Your email** and **Your password**: the template creates you as the organization's owner, and you sign in with that email and password. The password is sealed in your browser; change it later in Zulip under **Personal settings** → **Account & privacy**. The template creates the organization only once, so changing these inputs later does nothing.

## First run

1. Open your Zulip address, shown on the zulip service in the Ployz dashboard, and sign in with your email and password.
2. Send a message in **#general** under a topic of your choice.
3. Choose the gear icon → **Invite users** and send your team an invite link.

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
