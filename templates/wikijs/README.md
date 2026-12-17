# Wiki.js

Wiki.js is an open-source wiki with Markdown, visual and AsciiDoc editors that several people can edit at once, page history, full-text search, comments and per-group permissions. This template runs Wiki.js 3 on PostgreSQL.

## What gets deployed

- **wikijs** (`ghcr.io/requarks/wiki:3`) on port `3000`, public, with Wiki.js's own `/_ready` check. It sets up and upgrades its database each time it starts, and creates your admin account the first time.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for pages and their history, users, settings, and the images and files you upload.

Wiki.js keeps uploads in the database and only a rebuildable cache on disk, so the wikijs service has no volume and can move between servers.

## Install

In the Ployz dashboard, choose **Create**, pick Wiki.js from the templates, and under **Customize** enter:

- **Admin email**: the email you sign in with.
- **Admin password**: at least 8 characters.

Then **Stage template** and **Deploy**.

## First sign-in

Open your Wiki.js address from the wikijs service in the Ployz dashboard and sign in with the admin email and password you chose. Wiki.js creates that account the first time it starts, so there's no setup form or default password. The install values are used once, so change your password later under **Profile** → **Authentication**.

Then open **Administration** → **Security**, turn on **Trust X-Forwarded-* Proxy Headers** and choose **Apply**. Ployz serves Wiki.js through a proxy, and Wiki.js needs this to see visitors' own addresses (for rate limits and the audit log) and that it runs on https (for sign-in providers).

Wiki.js keeps its own accounts, so there's no Ployz login in front of it. A new wiki is private: visitors who aren't signed in only see the sign-in page. Add people under **Administration** → **Users**, or a sign-in provider under **Administration** → **Authentication**.

## Email

The template doesn't set up email, so Wiki.js sends no password resets, welcome messages or notifications. To send mail, add your server under **Administration** → **Mail**, and put your Wiki.js address in **Site Hostname** under **Administration** → **General**: Wiki.js doesn't send mail while the site answers on any hostname, which its Administration dashboard flags in red. Wiki.js saves these in PostgreSQL, like every setting you change under **Administration**, so they survive deploys.

## Coming from Wiki.js 2

Wiki.js 3 is a rewrite and doesn't upgrade a 2.x database in place. Export your 2.x wiki with **Administration** → **Utilities** → **Export for Wiki.js 3.x** and import it here, as the [upgrade guide](https://docs.js.wiki/setup/upgrade#upgrade-from-2x) describes.

## Links

- [Wiki.js documentation](https://docs.js.wiki)
- [Wiki.js on GitHub](https://github.com/requarks/wiki)
