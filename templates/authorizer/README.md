# Authorizer

[Authorizer](https://authorizer.dev) is an open-source authentication and authorization server for your apps: sign-up and login, magic links, social sign-in, passkeys, two-factor login, roles and OAuth 2.0 / OpenID Connect, with an admin dashboard.

## What gets deployed

- **authorizer** (`lakhansamani/authorizer`), public on port `8080`, checked at `/healthz`. Authorizer 2 reads its settings only as flags, so a `sh -c` start command turns the service's variables into flags. `--url` is the service's https address. The client ID, client secret, JWT secret (HS256) and encryption key are generated at install and sealed. The admin dashboard's password is the admin secret you choose at install. Logs run at info level.
- **postgres** (`postgres()`), with its own volume, holding users, clients and settings.
- **redis** (`redis()`), holding sessions, so the Authorizer service has no volume.

## First run

Open the authorizer service's address: it opens the admin dashboard. Sign in as `admin` with your admin secret. Your users sign up and in at `/app`.

## Connecting apps

Authorizer accepts sign-ins from, and redirects back to, only its own address until you list your apps: add `ALLOWED_ORIGINS` (comma-separated origins such as `https://app.example.com`) to the authorizer service's variables and deploy. The template passes it to `--allowed-origins` after the service's own address.

## Email

Authorizer sends no email until you add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` and `SMTP_SENDER_EMAIL` (and optionally `SMTP_SENDER_NAME`) to the authorizer service's variables and deploy. Then **Forgot Password?** sends a reset link; magic links and email verification also need `--enable-magic-link-login` or `--enable-email-verification` in the start command. Until email is set up, **Forgot Password?** sends nothing, and no reset links are written to the logs.

## Links

- Docs: https://docs.authorizer.dev
- Source: https://github.com/authorizerdev/authorizer
