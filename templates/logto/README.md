# Logto

Logto is an open-source identity platform for app developers: ready-made sign-in and sign-up pages, passwords, passwordless codes, passkeys and two-factor login, social and enterprise sign-in, roles and API permissions, and organizations, which your apps use over OpenID Connect and OAuth 2.0. This template runs Logto's official image on PostgreSQL and Redis, with its admin console on a second address.

## What gets deployed

- **logto** (`svhd/logto`), public on port `3001`, checked at `/api/status`. Its address is your Logto endpoint (`ENDPOINT`): your apps send people to its sign-in page, and the OIDC issuer is `https://<logto address>/oidc`. Before each deploy it runs Logto's database seed, which skips an existing database, and its database alterations. It keeps nothing on disk.
- **admin** (`caddy:2`), public on port `3002`. Its address is the admin console (`ADMIN_ENDPOINT`). Logto serves the console on its own port and needs a separate address for it, and a Ployz service has one public address, so this small proxy forwards to the logto service's console port.
- **postgres**: PostgreSQL from the shared `postgres()` block, with the `logto` database and a generated password. Users, apps, settings and signing keys live here.
- **redis**: Redis from the shared `redis()` block, Logto's cache.

The Secret Vault key (`SECRET_VAULT_KEK`), which encrypts tokens Logto keeps for social and enterprise connectors, is generated at install and sealed.

## First run

1. Open the admin service's address and choose **Create account**. The first account becomes the admin, and the console closes sign-up after it, so do this right after the deploy.
2. Under **Applications**, create your app from a framework guide or an app type and add its redirect URI.
3. Give your app the endpoint `https://<logto address>`, the app ID and the app secret, and sign in through Logto.

## Notes

- **End-user sign-up is on by default.** Logto's sign-in page offers **Create account**. Turn off **Enable user registration** under **Sign-in & account** → **Sign-up and sign-in** → **Advanced options** for invite-only sign-in.
- **Email** needs an email connector under **Connectors**. Without one, Logto offers username and password only and logs no codes.
- **Custom domains**: `ENDPOINT` and `ADMIN_ENDPOINT` follow each service's public address, so a domain added to either service takes effect on the next deploy.

## Links

- [Logto documentation](https://docs.logto.io)
- [Deployment and configuration](https://docs.logto.io/logto-oss/deployment-and-configuration)
- [Logto on GitHub](https://github.com/logto-io/logto)
