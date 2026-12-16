# listmonk

listmonk is a self-hosted newsletter and mailing list manager: lists and subscribers with custom attributes, campaigns with a rich text, Markdown, HTML or visual editor, templates, open and click tracking, double opt-in, bounces, subscription forms and an API. This template runs the official listmonk image on PostgreSQL.

## What gets deployed

- **listmonk** (`listmonk/listmonk`) on port `9000`, public, with the `/health` health check. Each start sets up the database the first time (`--install --idempotent`), applies any upgrade migrations (`--upgrade`), then runs listmonk, as listmonk's own Docker Compose file does.
- **postgres** for subscribers, lists, campaigns, settings and statistics.
- The **listmonk-uploads** volume (2 GB) at `/listmonk/uploads`, for images you upload in the campaign editor.

## Install

In the Ployz dashboard, choose **Create**, pick listmonk from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First run

1. Open your listmonk address from the listmonk service in the Ployz dashboard and choose **Login**, or go to `/admin`. listmonk shows a form to create the Super Admin account. Whoever finishes it first becomes the admin, so do it right after the deploy.
2. Go to **Settings** → **General** and set **Root URL** to your listmonk address, such as `https://listmonk-….ployz.app`. listmonk keeps its settings in PostgreSQL, where the template can't reach them, so it starts as `http://localhost:9000`, and the unsubscribe, tracking and form links in your emails use it. On the same page, set **Default `from` email** to a sender your mail provider accepts; it starts as `noreply@listmonk.yoursite.com`, which providers reject.
3. Under **Settings** → **SMTP**, enter your mail provider's host, port, username and password, save, then choose **Test connection**. listmonk starts with a `localhost:25` server that doesn't exist, so nothing is sent until you do this.
4. Create a list, add subscribers or import them from CSV, and send your first campaign. listmonk installs two sample lists, two sample subscribers and a draft campaign, which you can delete.

listmonk keeps its own accounts, so there's no Ployz login in front of it. Subscribers reach its subscription forms, unsubscribe pages, archive and tracking links without one, and the API takes API users you create under **Users**.

## Settings

Everything under **Settings** is saved in PostgreSQL, so it stays through deploys and image updates. Media can move to S3 under **Settings** → **Media**; otherwise uploads stay on the `listmonk-uploads` volume, which keeps the listmonk service on one server.

## Links

- [listmonk documentation](https://listmonk.app/docs/)
- [Installation](https://listmonk.app/docs/installation/)
- [listmonk on GitHub](https://github.com/knadh/listmonk)
