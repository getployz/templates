# Verdaccio

Verdaccio is a lightweight private npm registry. Publish your own packages to it, install them with npm, pnpm, Yarn or Bun, and let it cache every public package you install through it. This template runs Verdaccio's official image with packages on a volume, a private registry, and your account ready.

## What gets deployed

- **verdaccio** (`verdaccio/verdaccio:7`) on port `4873`, public, with Verdaccio's own `/-/ping` check. Its public URL is your HTTPS address. Published packages, the cache of public packages and the account file are on the `verdaccio-data` volume (10 GB) at `/verdaccio/storage`.
- **verdaccio-settings**, a config with Verdaccio's `config.yaml` and the small script that creates your account, mounted at `/verdaccio/conf`.

## Install

In the Ployz dashboard, choose **Create**, pick Verdaccio from the templates, fill in **Username** and **Password**, then **Stage template** and **Deploy**.

Before Verdaccio starts, the deploy adds that account to Verdaccio's htpasswd file if it isn't there yet. Later deploys leave an existing account alone, so a new password in `VERDACCIO_ADMIN_PASSWORD` changes nothing; change your password with `npm profile set password`. A new name in `VERDACCIO_ADMIN_USERNAME` adds another account on the next deploy, which is also the way back in if you forget your password.

## Use it

Open your Verdaccio address from the verdaccio service in the dashboard and choose **Login** to browse your packages. On your computer:

```bash
npm login --registry https://<your Verdaccio address>/
npm config set registry https://<your Verdaccio address>/
npm publish
```

Verdaccio keeps its own accounts and npm signs in with them, so there's no Ployz login in front of it.

## Who can get in

The registry is private. Installing, publishing and the web page all need an account, and `max_users: 1` in `config.yaml` stops anyone else from signing up with `npm adduser`. To add teammates or a CI account, open the `verdaccio-settings` config on the verdaccio service, raise `max_users`, deploy, and have each one run `npm adduser --registry https://<your Verdaccio address>/`. Lower it again once they have.

To change who can read or publish what, edit the `packages` section of `config.yaml` in the same config and deploy. See Verdaccio's [package access](https://verdaccio.org/docs/protect-your-dependencies/) docs.

## Email

Verdaccio sends no email and has no password reset. Keep your password in a password manager.

## Links

- [Verdaccio documentation](https://verdaccio.org/docs/what-is-verdaccio)
- [Configuration file](https://verdaccio.org/docs/configuration)
- [Verdaccio on GitHub](https://github.com/verdaccio/verdaccio)
