# Wiki.js

Wiki.js is an open-source wiki with Markdown, visual and HTML editors, page history, search, comments and per-group permissions. This template runs Wiki.js 2 on PostgreSQL.

## What gets deployed

- **wikijs** (`ghcr.io/requarks/wiki:2.5`) on port `3000`, public, with Wiki.js's own `/healthz` check. It sets up and upgrades its database tables each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for pages and their history, users, settings, and the images and files you upload.

Wiki.js keeps uploads in the database and only a rebuildable cache on disk, so the wikijs service has no volume. High-availability mode is on, so several Wiki.js copies stay in sync through PostgreSQL if you add replicas.

## Install

In the Ployz dashboard, choose **Create**, pick Wiki.js from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Wiki.js address from the wikijs service in the Ployz dashboard. A new Wiki.js opens on its setup form: enter the administrator's email and a password of at least 6 characters, replace **Site URL** with your Wiki.js address (starting with `https://`, no trailing slash), and choose **Install**. Wiki.js makes that account the administrator and takes you to its sign-in page. Do this right after the deploy, because whoever finishes the form first becomes the administrator.

Wiki.js keeps its own accounts, so there's no Ployz login in front of it. Add people under **Administration** → **Users**, or a sign-in provider under **Administration** → **Authentication**.

## Search

A new Wiki.js searches page titles and descriptions. For search inside page text, open **Administration** → **Search Engine**, pick **Database - PostgreSQL**, choose **Apply**, then **Rebuild Index**.

## Email

The template doesn't set up email, so Wiki.js sends no password resets or invitations; it only logs that mail isn't set up, without any reset link. Add your mail server under **Administration** → **Mail**. Wiki.js saves it in PostgreSQL, as it does every setting you change under **Administration**, so it survives deploys.

## Links

- [Wiki.js documentation](https://docs.requarks.io)
- [Wiki.js on GitHub](https://github.com/requarks/wiki)
