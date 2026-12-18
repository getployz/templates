# Calibre-Web Automated

Calibre-Web Automated is an ebook library you run in your browser. Upload books and it converts them to the format you pick, fixes their metadata and covers, and shelves them in a Calibre library, which you read in the browser, browse from ebook apps over OPDS, or sync to a Kobo or KOReader. This template runs it from its official Docker image, with the library and its settings on volumes.

## What gets deployed

- **calibre-web-automated** (`crocodilestick/calibre-web-automated:v4.0.8`) on port `8083`, public, with its own `/health` check, which passes once the Calibre library opens. Before each deploy it sets up the admin account on a fresh install.
- **calibre-web-automated-data** volume (5 GB) at `/config`: users, settings, its own backups of the original files it processed, and its logs.
- **calibre-web-automated-library** volume (20 GB) at `/calibre-library`: the Calibre library, its `metadata.db` and your books. Calibre-Web Automated creates an empty library there on the first start.
- **calibre-web-automated-ingest** volume (5 GB) at `/cwa-book-ingest`: the ingest folder. Uploads land here, and Calibre-Web Automated imports and then removes them.

Calibre-Web Automated publishes only full release tags such as `v4.0.8`, so the template pins one and a new template version moves it forward.

## Install

In the Ployz dashboard, choose **Create**, pick Calibre-Web Automated from the templates, and under **Customize** enter an **Admin password** of 8 to 64 characters. Then **Stage template** and **Deploy**.

## First sign-in

Open your Calibre-Web Automated address from the calibre-web-automated service in the Ployz dashboard and sign in as `admin` with the password you chose. A plain install starts with the well-known `admin` / `admin123` login and never asks you to change it; this template gives the admin your password before the app starts, so that login never works on your instance. The install value is used once, so change your password later in the app, under your profile.

Calibre-Web Automated keeps its own accounts, which ebook apps, Kobo sync and KOReader sign in with, so there's no Ployz login in front of it. Public sign-up is off; the admin adds people under **Settings** (the tools icon in the top bar) → **Add New User**.

## Email

The template doesn't set up email, so Send to eReader and password resets don't work until you add an SMTP server under **Settings** → **Edit Email Server Settings**. Without one, the admin changes a password by choosing the user's name under **Users** on the **Settings** page.

## Links

- [Calibre-Web Automated on GitHub](https://github.com/crocodilestick/Calibre-Web-Automated)
- [Calibre-Web Automated wiki](https://github.com/crocodilestick/Calibre-Web-Automated/wiki)
