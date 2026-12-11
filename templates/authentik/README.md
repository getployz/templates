# authentik

authentik is an open-source identity provider and single sign-on server, a self-hosted alternative to Okta, Auth0 or Microsoft Entra ID. Your apps hand sign-in to it over OpenID Connect, OAuth 2.0 or SAML; LDAP and RADIUS work through an extra outpost you run yourself. It gives them user accounts and groups, passkeys and two-factor login, social and enterprise logins, and a page where each user sees their apps. Its proxy provider can also put a login in front of apps that have none.

This template follows authentik's official Docker Compose setup, a server and a worker on PostgreSQL, and makes it ready for a public address: your admin account exists from the first deploy, and uploaded files live in S3 storage instead of a folder the two containers share.

## What gets deployed

- **authentik** (`ghcr.io/goauthentik/server:2026.11`, `server`) on port `9000`, public over your Server's HTTPS. Ployz checks `/-/health/ready/`. It trusts `X-Forwarded-*` headers only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends, so a visitor can't spoof their address. The server also runs authentik's embedded outpost for proxy providers.
- **worker** (the same image, `worker`) runs blueprints and background tasks. It has no public address.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for everything else: users, applications, sessions, the cache and the task queue. authentik no longer uses Redis.
- **s3** (SeaweedFS) for application icons, brand logos and other uploads, on a public address because the browser loads them through short-lived signed links.

The authentik and worker services keep nothing on disk, so either can move between Servers. `AUTHENTIK_SECRET_KEY` is generated once at install and shared by both.

## Install

In the Ployz dashboard, choose **Create**, pick authentik from the templates, type an **Admin email** and an **Admin password**, then **Stage template** and **Deploy**. The first start takes a minute or two while the worker sets up the database.

## First sign-in

Open your authentik address from the authentik service in the Ployz dashboard and sign in as `akadmin` with the password you chose at install. Choose **Admin interface** to manage authentik.

Other authentik installs start on an open `/if/flow/initial-setup/` page where whoever arrives first sets the admin password. Here the first deploy creates `akadmin` from your install inputs, and the authentik service only passes its health check once `akadmin` exists, so that page is closed before your address goes live. If the first deploy fails that check with `Blueprint invalid` in the logs, fix `AUTHENTIK_BOOTSTRAP_EMAIL` on the authentik and worker services and deploy again. authentik reads the inputs on its first start only: change your password later under **Settings** in authentik, not in the variables.

authentik keeps its own accounts and is the sign-in for your other apps, so there's no Ployz login in front of it.

## Connect an app with OpenID Connect

1. In the admin interface, open **Applications** → **Applications** → **New Application**.
2. Name the application, pick **OAuth2/OpenID Provider**, choose an authorization flow, and add your app's redirect URI. Keep the client **Confidential** for a server-side app; pick **Public** for a single-page or mobile app.
3. Give your app the client ID, the client secret, and the issuer from the provider's page, `https://<your authentik address>/application/o/<app slug>/`.
4. Add people under **Directory** → **Users** → **New User** (an **Internal User**), and give each a password with **Set password**.

## Email

The template doesn't set up email, and authentik ships without a recovery flow, so there are no self-service password resets and no reset links in the logs. To add them, set `AUTHENTIK_EMAIL__HOST`, `AUTHENTIK_EMAIL__PORT`, `AUTHENTIK_EMAIL__USERNAME`, `AUTHENTIK_EMAIL__PASSWORD`, `AUTHENTIK_EMAIL__USE_TLS` and `AUTHENTIK_EMAIL__FROM` on both the authentik and worker services, deploy, apply the *Example - Recovery with email verification* blueprint under **Customization** → **Blueprints**, and pick its flow as the recovery flow under **System** → **Brands**.

## Custom domain

Add the domain to the authentik service and deploy. authentik builds issuer and redirect URLs from the address a visitor used, so update the issuer in your apps. It saves its **Base URL** on the first start only, so change it under **System** → **Settings** as well.

## Links

- [authentik documentation](https://docs.goauthentik.io)
- [Docker Compose installation](https://docs.goauthentik.io/install-config/install/docker-compose/)
- [Automated install](https://docs.goauthentik.io/install-config/automated-install/)
- [S3 storage](https://docs.goauthentik.io/sys-mgmt/ops/storage-s3/)
- [authentik on GitHub](https://github.com/goauthentik/authentik)
