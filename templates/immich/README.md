# Immich

Immich is a self-hosted photo and video backup app, an open-source alternative to Google Photos. Its iOS and Android apps back up your camera roll to your own server, and the web app shows everything in a timeline with albums, shared links, a map, memories, face recognition and smart search. This template self-hosts Immich with the same services and images as Immich's official Docker Compose file.

## What gets deployed

- **immich** (`ghcr.io/immich-app/immich-server:v3`) on port `2283`, public, with Immich's own `/api/server/ping` check. It serves the web app and the API the mobile apps use, and runs the background jobs: thumbnails, metadata, video transcoding and backups. Your library is on the `upload` volume at `/data` (50 GB to start).
- **machine-learning** (`ghcr.io/immich-app/immich-machine-learning:v3`), private, for smart search, face recognition, duplicate detection and OCR. It downloads its models into the `model-cache` volume the first time it needs each one. Not in the Lite variant.
- **postgres**: Immich's PostgreSQL 18 build with the VectorChord and pgvector extensions (`ghcr.io/immich-app/postgres`), which Immich requires for search. It runs from the shared `postgres()` block with a generated password.
- **valkey** (`valkey/valkey:9.2`), the job queue, with a generated password.

## Variants

Pick one under **Customize** when you install:

- **With smart search (ML)**, the default, runs all four services. Give it a server with 4 GB of memory or more.
- **Lite, no ML** leaves the machine-learning service out and starts with machine learning switched off in Immich. Backup, albums, sharing, the map and search by file name, date, place and camera all work. It fits in 2 GB of memory.

## First run

1. Open your Immich address, shown on the immich service in the Ployz dashboard, and choose **Getting Started**.
2. Create the admin account with your email, a password and your name. The first person to open the address gets this form, so do it right after the deploy.
3. Sign in and go through Immich's short setup. Then drag photos onto the page or choose **Upload**.
4. Install the Immich app on your phone, enter your Immich address as the server URL, sign in and turn on backup.

There's no public sign-up: once the admin exists, Immich refuses another admin sign-up, and the admin adds everyone else under **Administration** → **Users**. Immich keeps its own accounts, which the mobile apps sign in with, so there's no Ployz login in front of it.

## Storage

Immich keeps originals, thumbnails, transcoded videos and its nightly database dumps on the `upload` volume. Immich doesn't support S3 or other object storage for the library, so the immich service keeps that volume and runs on one server. Grow the volume in the dashboard under its **Settings** → **Storage limit** → **Grow**; Immich keeps running while it grows.

Back up the postgres service and the `upload` volume, and keep a copy off the server.

## Links

- [Immich documentation](https://docs.immich.app)
- [Immich on GitHub](https://github.com/immich-app/immich)
- [Immich's Docker Compose install](https://docs.immich.app/install/docker-compose)
