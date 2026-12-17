# Audiobookshelf

Audiobookshelf is a free server for the audiobooks, ebooks and podcasts you own. It sorts your files into libraries with covers, authors, series and chapters, streams them to a browser or its phone apps, and remembers where each person stopped. It also subscribes to podcasts and downloads new episodes for you. This template runs Audiobookshelf from its official Docker image.

## What gets deployed

- **audiobookshelf** (`ghcr.io/advplyr/audiobookshelf:2.39.0`) on port `80`, public, with Audiobookshelf's own `/healthcheck` check.
- **audiobookshelf-data** volume (5 GB) at `/data`: its SQLite database in `/data/config`, and covers, cache, logs and its own backups in `/data/metadata`.
- **audiobookshelf-audiobooks** volume (20 GB) at `/audiobooks`, for a books library.
- **audiobookshelf-podcasts** volume (10 GB) at `/podcasts`, for a podcasts library.

Audiobookshelf publishes only full version tags such as `2.39.0`, so the template pins one and moves to new releases in template updates. Audiobookshelf keeps everything in SQLite and on disk, with no option for an outside database or S3, so it runs as one service with volumes.

## First run

1. Open your Audiobookshelf address, shown on the audiobookshelf service in the Ployz dashboard. On **Initial Server Setup**, pick the root user's name and password. Whoever fills in this form first becomes the root user, so do it right after the deploy.
2. Audiobookshelf opens on **Libraries**: choose **Add your first library**, keep the **Books** media type, add the folder `/audiobooks` and create it. Add a **Podcasts** library on `/podcasts` too if you want podcasts.
3. Choose **Upload** in the top bar, pick the library and folder, and drag in a book's folder or files. Open the book and press **Play**.
4. Sign in from the Audiobookshelf app on your phone with your Audiobookshelf address, user and password.

## Logins

Audiobookshelf keeps its own users, which its phone apps sign in with, so there's no Ployz login in front of it. The root user and admins add people under **Settings** → **Users**. Audiobookshelf sends no password-reset email (its email settings only send ebooks to e-readers), so an admin resets a forgotten password there.

## Files and storage

Ployz gives services volumes, not folders on the server's own disk, so your books live on the `audiobookshelf-audiobooks` volume and you add them with Audiobookshelf's **Upload** page. Grow a volume in the dashboard under its **Settings** → **Storage limit** → **Grow**.

## Links

- [Audiobookshelf documentation](https://www.audiobookshelf.org/docs)
- [Audiobookshelf on GitHub](https://github.com/advplyr/audiobookshelf)
- [Audiobookshelf apps](https://github.com/advplyr/audiobookshelf-app)
