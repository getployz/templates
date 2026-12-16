# Matrix

[Matrix](https://matrix.org) is an open, federated network for chat: rooms, direct messages, threads, file sharing and calls, end-to-end encrypted in private conversations. This template runs your own Matrix homeserver, [Synapse](https://github.com/element-hq/synapse), on PostgreSQL, with the [Element](https://github.com/element-hq/element-web) web app pointed at it and the [Ketesa](https://github.com/etkecc/ketesa) admin console. It's a self-hosted alternative to Slack or Discord whose users can also talk to anyone on matrix.org and other Matrix servers.

## What gets deployed

- **matrix** (`ghcr.io/element-hq/synapse:v1.167.0`) on port `8008`, public, with Synapse's own `/health` check. It serves the Matrix client and federation APIs on one https address, and answers `/.well-known/matrix/client` and `/.well-known/matrix/server` there. Its settings are in the **matrix-synapse-config** config (`homeserver.yaml`), and uploaded media and the server's signing key are on the **matrix-data** volume.
- **matrix-element** (`ghcr.io/element-hq/element-web:v1.12.37`) on port `8080`, public: Element Web, set up in the **matrix-element-config** config to use your homeserver.
- **matrix-admin** (`ghcr.io/etkecc/ketesa:v1`) on port `8080`, public: an admin console for users, registration tokens, rooms, media and reports, locked to your homeserver.
- **matrix-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) holds accounts, rooms and messages. Its database is created with the `C` collation and character type that Synapse requires.

## First run

Choose an **Admin username** and **Admin password** when you install. On its first start, Synapse creates that account as a server admin, through its registration shared secret, which the template generates and keeps sealed. If Synapse refuses the username, the matrix service stops and its logs say why; fix `SYNAPSE_ADMIN_USER` and deploy again. Once the account exists, the template records that on the matrix-data volume and never registers it again, so changing the inputs later does nothing; change the password in Element.

1. Open the matrix-element address and sign in with your admin username and password.
2. Create a room with **+** → **New room** and send a message.
3. To add people, open the matrix-admin address, sign in with the same account, and create a token under **Registration tokens** → **Create**. People choose **Create account** in Element and enter it. Registration is otherwise closed (`registration_requires_token`), so nobody can sign up without a token. You can also create accounts directly under **Users**.

Synapse, Element and the admin console keep Matrix's own accounts, which the mobile apps and other servers use too, so there's no Ployz login in front of them.

## Your server name and federation

Synapse's server name, the part after the colon in every Matrix ID, is the matrix service's address when Synapse first starts. The template saves it on the matrix-data volume, so a domain you add later doesn't rename the server: Synapse can't change its server name once it has users. To use your own domain in Matrix IDs, choose **Custom domain** for the matrix service at install.

Federation is on. Synapse serves `/.well-known/matrix/server` pointing other servers at port 443 of the same address (`serve_server_wellknown`), so federation needs no port 8448. We checked a deploy with [matrix.org's federation tester](https://federationtester.matrix.org). To turn federation off, add `federation_domain_whitelist: []` to `homeserver.yaml` in the matrix-synapse-config config and deploy.

## Differences from upstream's Docker setup

Synapse's Docker image expects you to run it once with `generate` and edit the result. Here the static settings are in the config, and the start command writes the server name, public URL and generated secrets (registration shared secret, macaroon key, form secret) to a second config file in the container before Synapse starts. Synapse reads its database host, user and password from the `PG*` variables, which reference the matrix-postgres service.

## Email

The template doesn't set up email, so Synapse turns password reset by email off, and Element says so. Synapse doesn't write reset links to its logs. A server admin can set anyone's password in the admin console under **Users**. To send email, add an [`email` section](https://element-hq.github.io/synapse/latest/usage/configuration/config_documentation.html#email) to `homeserver.yaml` and deploy.

## Limits

- Media is on the matrix-data volume, so the matrix service runs on one server. Synapse's S3 storage needs a module this image doesn't include.
- There's no TURN server, so a one-to-one call between two strict networks can fail, and there's no Element Call or LiveKit for group calls.
- Synapse and Element Web are published only as full version tags. Update by setting the service's **Container image** to a newer tag and deploying; back up matrix-postgres first.

## Links

- [Synapse documentation](https://element-hq.github.io/synapse/latest/)
- [Synapse configuration options](https://element-hq.github.io/synapse/latest/usage/configuration/config_documentation.html)
- [Element Web configuration](https://github.com/element-hq/element-web/blob/develop/docs/config.md)
- [Ketesa](https://github.com/etkecc/ketesa)
