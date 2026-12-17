# Linkwarden

Linkwarden is a bookmark manager that keeps a copy of every page you save. For each link it makes a full-page screenshot, a PDF, a readable copy and a single-file HTML copy in a headless browser, so the page is still there when the original changes or disappears. Links go into collections and tags you can share, with full-text search. This template self-hosts Linkwarden on PostgreSQL, Meilisearch and S3.

## What gets deployed

- **linkwarden** (`ghcr.io/linkwarden/linkwarden:v2.17.0`) on port `3000`, public, with the web app and the archiving worker in one service. It migrates its database on every start, signs sessions with a generated `NEXTAUTH_SECRET`, and keeps nothing on disk. Its health check is Linkwarden's `/api/v1/logins`.
- **postgres** (PostgreSQL) for links, collections, tags and users.
- **meilisearch** (Meilisearch) for full-text search, with a generated master key.
- **s3** (SeaweedFS), private, with a `linkwarden` bucket for every screenshot, PDF and page copy. Linkwarden serves the files itself, so the bucket needs no public address.

Linkwarden publishes only full release tags, so the template pins one and a new template version moves it forward.

## First sign-in

Open your Linkwarden address from the linkwarden service in the Ployz dashboard and choose **Sign Up**. The first account becomes the server admin, so make it right after the deploy, then sign in. Linkwarden keeps its own accounts, so there's no Ployz login in front of it.

Sign-up stays open to anyone with the address until you set `NEXT_PUBLIC_DISABLE_REGISTRATION` to `true` on the linkwarden service and deploy. After that the admin adds people under **Server Administration** → **User Administration**.

## Email

The template doesn't set up email, so Linkwarden hides **Forgot Password?** and sends no mail; it doesn't write reset links to its logs. To send mail, set `NEXT_PUBLIC_EMAIL_PROVIDER=true`, `EMAIL_FROM` and `EMAIL_SERVER` (an SMTP URL, Sealed) on the linkwarden service and deploy.

## Links

- [Linkwarden documentation](https://docs.linkwarden.app)
- [Linkwarden on GitHub](https://github.com/linkwarden/linkwarden)
