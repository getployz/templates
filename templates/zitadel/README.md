# ZITADEL

ZITADEL is an open-source identity and access management platform: single sign-on for your apps over OpenID Connect, OAuth 2.0 and SAML, with passwords, passkeys, two-factor login, social and enterprise sign-in, and organizations for multi-tenant and B2B apps. This template runs the ZITADEL server on PostgreSQL behind your Server's HTTPS.

## What gets deployed

- **zitadel** (`ghcr.io/zitadel/zitadel`), public on port `8080`, checked at `/debug/ready`. One address serves the console (`/ui/console`), the login pages (`/ui/login`), OpenID Connect and SAML, and the APIs. It runs `start-from-init`, which sets up and migrates the database on start, and keeps nothing on disk.
- **postgres**: PostgreSQL from the shared `postgres()` block, with the `zitadel` database and a generated password. ZITADEL stores every event and its read models here.

The template sets ZITADEL's external domain from the service's public address, with port 443 and `--tlsMode external`, since ZITADEL answers only for the domain it was told about. The 32-character master key, which encrypts secrets in the database, is generated at install and sealed.

## Install inputs

- **Admin email**: the first admin's login name and email, marked verified.
- **Admin password**: at least 8 characters with an uppercase letter, a lowercase letter, a digit and a symbol, ZITADEL's default password policy.

ZITADEL reads both on its first start only. Change them later in the console.

## First run

1. Open the zitadel service's address and sign in with the admin email and password. Set up two-factor login or choose **Skip**.
2. In the console, choose **Projects** → **Create New Project**, then add an application under **Applications** → **New** with your app's redirect URI.
3. Give your app the client ID (and secret) and the issuer `https://<your ZITADEL address>`.

## Notes

- **Sign-up is off.** The template turns off self-registration for the instance, so only users you create or invite can sign in. Turn on **User Registration allowed** under **Default settings** → **Login Behavior and Security** when your app's users should sign up themselves.
- **Email** needs an SMTP provider under **Default settings** → **SMTP Provider**. Without one, ZITADEL sends nothing and logs no reset codes.
- **Login UI.** The template uses ZITADEL's built-in login, served by the server itself. ZITADEL 4's newer Login V2 runs as a separate service sharing a login-client token file with the server; the built-in login is supported throughout ZITADEL 4.
- **APIs.** REST, gRPC-Web and Connect work over the https address. Plain gRPC over HTTP/2 (`grpcurl`, gRPC-transport SDKs and tools) doesn't yet, because the Ployz proxy talks HTTP/1.1 to the service.
- **Caching.** ZITADEL's Redis cache is an experimental beta, so the template leaves caching off, as ZITADEL does by default.

## Links

- [ZITADEL documentation](https://zitadel.com/docs)
- [Self-hosting ZITADEL](https://zitadel.com/docs/self-hosting/deploy/overview)
- [ZITADEL on GitHub](https://github.com/zitadel/zitadel)
