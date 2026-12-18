# Remark42

Remark42 is an open-source, privacy-focused comment engine you embed in your own site. It has no ads and no tracking, keeps every comment on your server, and lets readers sign in anonymously, by email or through providers such as GitHub and Google, reply in threads, vote and subscribe to replies.

## What gets deployed

- **remark42** (`umputun/remark42`), public on port `8080`, with Remark42's `/ping` check. A 5 GB `remark42-data` volume at `/srv/var` holds the comments (BoltDB), uploaded images, avatars and Remark42's own daily backups.

`SECRET`, which signs sign-in tokens, is generated at install and sealed. `REMARK_URL` follows the service's address. Anonymous sign-in is on, so comments work as soon as the deploy finishes.

## Inputs

The SMTP fields are optional. Fill them in to turn on email sign-in and reply notifications; Remark42 sends no email without them. The template uses STARTTLS, which most providers offer on port 587. For a server that only offers TLS on port 465, set `SMTP_TLS=true` and `SMTP_STARTTLS=false` on the remark42 service.

## First run

1. Open the service's address with `/web/` added. That's Remark42's demo page, with a comment box for the site `remark`.
2. Sign in, by email or with a name, and post a comment.
3. To become the admin, sign in by email, copy your user ID from your profile (choose your name above the comment box), add it as `ADMIN_SHARED_ID` on the remark42 service and deploy. Admins moderate under each comment.
4. Embed the comment box in your site with `remark_config` and the `/web/embed.mjs` script, as in [Remark42's installation guide](https://remark42.com/docs/getting-started/installation/).

## Settings

Add variables to the remark42 service, for example:

- `ADMIN_SHARED_ID`: comma-separated user IDs of the admins.
- `SITE`: comma-separated site IDs, for several sites on one Remark42.
- `ALLOWED_HOSTS`: the sites allowed to embed the comments. Add the Remark42 address too, or its `/web/` demo page can't show them.
- `AUTH_ANON=false` to require a real sign-in; `AUTH_GITHUB_CID` and `AUTH_GITHUB_CSEC` and the like for sign-in providers.
- `PREMODERATION`: Remark42 holds comments with links from readers who aren't admins or verified (`links`) until an admin approves them. Set `first` or `all` to hold more, or `none` to hold nothing.

See [Remark42's parameters](https://remark42.com/docs/configuration/parameters/) for the full list.

## Links

- [Remark42](https://remark42.com)
- [Remark42 documentation](https://remark42.com/docs/getting-started/)
- [Source on GitHub](https://github.com/umputun/remark42)
