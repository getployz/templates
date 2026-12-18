# OpnForm

OpnForm is an open-source form builder, an alternative to Typeform and Tally: build forms with logic, file uploads and your own design, share or embed them, and read every answer on your own server. This template runs it the way OpnForm's own Docker setup does, with PostgreSQL, Redis and an S3 store for uploaded files.

## What gets deployed

- **opnform** (`nginx:1.30-alpine`) on port `80`, public. It sends `/api` and a few other routes to the api service over FastCGI and everything else to the ui service, as OpnForm's own nginx setup does. Its check is OpnForm's `/api/healthcheck`, which answers only when PostgreSQL and Redis do.
- **api** (`jhumanj/opnform-api`), OpnForm's Laravel API on PHP-FPM. A step before each deploy runs its database migrations. Its check asks PHP-FPM for the same health route. The `api-storage` volume (1 GB) keeps the keys OpnForm makes for MCP sign-ins.
- **worker** and **scheduler** on the same image, for OpnForm's queued jobs (integrations, emails, visitor countries in analytics) and its scheduled tasks.
- **ui** (`jhumanj/opnform-client`), OpnForm's Nuxt web app.
- **postgres** (PostgreSQL 18) for forms, answers, users and settings, and **redis** (Redis 8.2) for the cache, sessions and job queue.
- **s3** (RustFS) on its own public address, for uploaded files. Browsers upload to it and download from it with short-lived signed links, so it needs to be public; every request to it needs its key or a link the api service signed.

## Install

In the Ployz dashboard, choose **Create**, pick OpnForm from the templates, then **Stage template** and **Deploy**. Nothing to fill in.

## First sign-in

Open your OpnForm address from the opnform service in the Ployz dashboard. OpnForm opens on its setup form: the first person to fill it in becomes the admin, so do it right after the deploy. After that there's no sign-up; teammates join through an email invitation from **Settings** → **Workspace settings** → **Members**, so set up email first. OpnForm keeps its own accounts, so there's no Ployz login in front of it. The free self-hosted edition has at most 2 users; more need an Enterprise license from OpnForm.

## Email

`MAIL_MAILER` is `array`, which drops every message: invitations, password resets and form notification emails aren't sent, and no reset link is written to the logs. To send mail, set `MAIL_MAILER` to `smtp` and the `MAIL_*` variables listed in the FAQ on the api and worker services, then deploy.

## License

OpnForm is open source under the [GNU AGPL-3.0](https://github.com/OpnForm/OpnForm/blob/main/LICENSE), except its `api/app/Enterprise` directory, which is under OpnForm's [Enterprise license](https://github.com/OpnForm/OpnForm/blob/main/api/app/Enterprise/LICENSE) and needs a license key.

## Links

- [OpnForm](https://opnform.com)
- [OpnForm docs](https://docs.opnform.com)
- [OpnForm on GitHub](https://github.com/OpnForm/OpnForm)
