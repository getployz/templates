# Keycloak

Keycloak is an open-source single sign-on and identity server, a self-hosted alternative to Auth0, Okta or Microsoft Entra ID. Your apps hand sign-in to it over OpenID Connect, OAuth 2.0 or SAML. It gives them user accounts, passkeys and two-factor login, social and enterprise logins (Google, GitHub, LDAP, Active Directory), roles and groups, and a self-service account page for each user.

Most Keycloak Docker and docker compose guides run `start-dev`, which is for local testing only. This template runs Keycloak in production mode.

## What gets deployed

- **keycloak** (`quay.io/keycloak/keycloak:26.8`) on port `8080`, public over your Server's HTTPS. It runs `start` (production mode) with:
  - `KC_HOSTNAME` set to the service's public address, so it follows a custom domain;
  - `KC_PROXY_HEADERS=xforwarded` and plain HTTP inside your private network, with TLS ending at your Server;
  - health and metrics on the private management port `9000`, where Ployz checks `/health/ready`.

  It keeps nothing on disk, so it can move between Servers. Keycloak applies its PostgreSQL and health settings when it starts, so a start takes about a minute.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for realms, clients, users and sessions.

## Install

In the Ployz dashboard, choose **Create**, pick Keycloak from the templates, type an **Admin password**, then **Stage template** and **Deploy**.

## First sign-in

Open your Keycloak address from the keycloak service in the Ployz dashboard. It opens the admin console's sign-in. Sign in as `admin` with the password you chose at install.

Keycloak marks this account as a temporary admin and shows a warning until you replace it. In the **master** realm, open **Users** → **Add user**, set a password under **Credentials**, then under **Role mapping** choose **Assign role** → **Realm roles** and assign `admin`. Sign in as that user and delete `admin`. Changing the password variable later doesn't change any account: Keycloak reads it only on its first start.

Keycloak keeps its own accounts and is the sign-in for your other apps, so there's no Ployz login in front of it. The admin console at `/admin` needs a Keycloak admin account.

## Connect an app

1. Choose **Manage realms** → **Create realm**. Keep **master** for Keycloak's own admins.
2. In the new realm, open **Clients** → **Create client**, pick **OpenID Connect**, and set your app's **Valid redirect URIs**. Turn on **Client authentication** for a server-side app to get a client secret under **Credentials**.
3. Add people under **Users**, or let them register by turning on **User registration** under **Realm settings** → **Login**.
4. Give your app the issuer `https://<your Keycloak address>/realms/<realm>`. Users manage their own profile, password and two-factor login at `/realms/<realm>/account`.

## Email

The template doesn't set up email, so Keycloak sends none: no password resets or email verification. Add your SMTP server per realm under **Realm settings** → **Email**, then turn on **Forgot password** and **Verify email** under **Realm settings** → **Login**.

## Links

- [Keycloak documentation](https://www.keycloak.org/documentation)
- [Running Keycloak in a container](https://www.keycloak.org/server/containers)
- [Configuring Keycloak for production](https://www.keycloak.org/server/configuration-production)
- [Keycloak on GitHub](https://github.com/keycloak/keycloak)
