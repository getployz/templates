# Karakeep

Karakeep (formerly Hoarder) is a bookmark and read-it-later app for links, notes, images and PDFs. It fetches each link in a headless Chrome, keeps the readable text, preview image and a screenshot, makes everything searchable, and with an OpenAI API key or a local model tags and summarizes what you save. This template self-hosts Karakeep with its headless Chrome, Meilisearch and S3 storage.

## What gets deployed

- **karakeep** (`ghcr.io/karakeep-app/karakeep`) on port `3000`, public, with the web app and the background workers in one service. It migrates its SQLite database on every start, keeps it on the `karakeep-data` volume, and signs sessions with a generated `NEXTAUTH_SECRET`. Its health check is Karakeep's `/api/health`.
- **chrome** (`ghcr.io/karakeep-app/karakeep-chrome`), private, Karakeep's own headless Chrome build, which the workers drive to crawl and screenshot pages.
- **meilisearch** (Meilisearch) for full-text search, with a generated master key.
- **s3** (SeaweedFS), private, with a `karakeep` bucket for every screenshot, image, PDF and upload. Karakeep serves the files itself, so the bucket needs no public address.

Karakeep publishes only full release tags, so the template pins one and a new template version moves it forward.

## Install inputs

- **OpenAI API key** (optional, Sealed): turns on AI tagging and summaries. Leave it empty to tag by hand, and set `OPENAI_API_KEY` on the karakeep service later if you change your mind. For Ollama or another OpenAI-compatible provider, see Karakeep's [AI providers](https://docs.karakeep.app/configuration/different-ai-providers).

## First sign-in

Open your Karakeep address from the karakeep service in the Ployz dashboard and choose **Sign up**. The first account becomes the admin, so make it right after the deploy. Karakeep keeps its own accounts, so there's no Ployz login in front of it.

Sign-up stays open to anyone with the address until you set `DISABLE_SIGNUPS` to `true` on the karakeep service and deploy. After that the admin adds people under **Admin settings** → **Users**.

## Email

The template doesn't set up email, so Karakeep can't send password reset links; it doesn't write them to its logs. The admin can set a new password for another user under **Admin settings** → **Users**. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (Sealed) and `SMTP_FROM` on the karakeep service and deploy.

## Links

- [Karakeep documentation](https://docs.karakeep.app)
- [Karakeep on GitHub](https://github.com/karakeep-app/karakeep)
