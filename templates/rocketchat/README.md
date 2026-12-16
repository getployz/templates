# Rocket.Chat

[Rocket.Chat](https://www.rocket.chat) is open-source team chat, a self-hosted alternative to Slack: public and private channels, threads, direct messages, discussions, file sharing, search, and desktop and mobile apps. This template runs it on MongoDB on your own server.

## What gets deployed

- **rocketchat** (`rocketchat/rocket.chat:9.1.0`) on port `3000`, public, with Rocket.Chat's own `/health` check. It keeps no volume: messages, settings and uploaded files all live in MongoDB.
- **rocketchat-mongodb** (`mongo:9.0`) runs as a one-member replica set named `rs0`, which Rocket.Chat needs for its change streams. The set is created on MongoDB's first start, its members authenticate with a generated key file, and its health check passes once the member is primary. Its data is on the **rocketchat-mongodb-data** volume.

Rocket.Chat connects to MongoDB directly (`directConnection=true`), because the replica set lists its one member by a loopback address.

### Version

Rocket.Chat publishes only full release tags, so the service runs 9.1.0 rather than a track. MongoDB runs 9.0, its newest long-term-support line; Rocket.Chat 9 needs MongoDB 8.0 or newer. To update Rocket.Chat, set the rocketchat service's **Container image** to the newer tag and deploy; it migrates its database on start.

### Differences from upstream's Docker Compose

Rocket.Chat's [compose files](https://github.com/RocketChat/rocketchat-compose) add init containers to fix volume ownership and run `rs.initiate`, plus NATS, Traefik and a Prometheus stack. Here:

- The MongoDB helper starts the replica set itself, with authentication on, so there are no init containers.
- Ployz gives the https address, so there's no Traefik.
- `AUTO_ACCEPT_FINGERPRINT` is `true`. Rocket.Chat fingerprints its site URL and database address, and when either changes, such as when you give it a custom domain, it otherwise stops to ask the admin whether this is a new workspace. One of our test installs showed that prompt after its first redeploy.
- It runs one instance. Several Rocket.Chat instances need NATS between them and an Enterprise license.

## First run

Open your Rocket.Chat address from the rocketchat service in the dashboard. Rocket.Chat opens its setup wizard, and the person who fills it in becomes the workspace's admin, so do it right after the deploy:

1. **Admin info**: your name, a username, your email and a password of at least 14 characters with upper- and lowercase letters, a number and a symbol.
2. **Organization info**.
3. **Register your workspace** with Rocket.Chat Cloud: enter your email and accept the terms. Rocket.Chat Cloud emails you; check that its security code matches the one the wizard shows, then choose **Verify Registration** in the email. Registering is free and turns on mobile push notifications, the Marketplace and license updates.

To skip registration, after the first two steps add the variable `OVERWRITE_SETTING_Show_Setup_Wizard` with the value `completed` on the rocketchat service and deploy. Rocket.Chat then opens the workspace on the free Community plan, and you sign in with the admin account from step 1. You can register later from **Manage** → **Workspace** → **Subscription**.

Rocket.Chat keeps its own accounts, and the desktop and mobile apps sign in with them, so there's no Ployz login in front of it. Sign-up is open by default; once your team has joined, set **Manage** → **Workspace** → **Settings** → **Accounts** → **Registration** → **Registration form** to **Disabled** or **Secret URL**.

## Email

The template doesn't set up email, so Rocket.Chat sends no invites, notifications or password resets. It logs "Email not sent: SMTP is not configured" and never writes the message or reset link to its logs. Set up SMTP under **Manage** → **Workspace** → **Settings** → **Email** → **SMTP**; settings changed in Rocket.Chat are saved in MongoDB and survive redeploys.

## Logs

Rocket.Chat 9.1 starts its instance service twice and logs `listen EADDRINUSE` from its TCP transporter every few seconds ([RocketChat/Rocket.Chat#36268](https://github.com/RocketChat/Rocket.Chat/issues/36268)). It's harmless on a single instance.

## Links

- [Rocket.Chat documentation](https://docs.rocket.chat)
- [Setup wizard](https://docs.rocket.chat/docs/complete-the-setup-wizard)
- [Rocket.Chat on GitHub](https://github.com/RocketChat/Rocket.Chat)
