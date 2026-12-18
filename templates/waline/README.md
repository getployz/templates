# Waline

Waline is an open-source comment system for static sites and blogs. You load its script in your pages, pointed at your Waline address, and every page gets comments with Markdown, emoji, replies, reactions and page view counts, moderated from Waline's own dashboard. This template runs the Waline server on PostgreSQL.

## What gets deployed

- **waline** (`lizheming/waline`), public on port `8360`, checked through Waline's comment feed (`/api/comment/rss`), which reads PostgreSQL and stays open when `SECURE_DOMAINS` is set. Before every deploy it creates Waline's tables in PostgreSQL if they're missing, since Waline doesn't create them itself. It keeps nothing on disk.
- **waline-postgres**: PostgreSQL from the shared `postgres()` block, with the `waline` database. It holds comments, page view counters and accounts.

`JWT_TOKEN`, which signs sign-in tokens, is generated at install and sealed. `SERVER_URL` follows the waline service's address. Waline's SQL query log is off, because at its default level it would write password hashes, 2FA secrets and email verification codes to the service's logs.

## First run

1. Open the waline service's address with `/ui` added, choose **Register**, and create your account. The first account becomes the administrator.
2. Add the comment box to your site with Waline's client script and your Waline address as `serverURL`, as in [Waline's quick start](https://waline.js.org/en/guide/get-started/).
3. Leave a comment on one of your pages and moderate it under **Comment** in the dashboard.

## Settings

Waline is set with variables on the waline service, all optional:

- `SECURE_DOMAINS`: the domains allowed to use Waline, comma-separated. Include the Waline address itself, or its dashboard at `/ui` is refused.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `AUTHOR_EMAIL`, `SITE_NAME`, `SITE_URL`: email notifications, sign-up verification and password resets. Without SMTP, Waline sends no email and nobody can reset a forgotten password.
- `COMMENT_AUDIT=true` holds new comments for approval; `FORBIDDEN_WORDS`, `TURNSTILE_KEY` and `TURNSTILE_SECRET` help with spam.
- `AKISMET_KEY`: Waline checks comments with Akismet through a key it shares between installs. Set your own key, or `false` to turn the check off.

See [Waline's server configuration](https://waline.js.org/en/reference/server/env.html) for the full list.

## Links

- [Waline](https://waline.js.org/en/)
- [Waline documentation](https://waline.js.org/en/guide/get-started/)
- [Source on GitHub](https://github.com/walinejs/waline)
