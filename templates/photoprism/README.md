# PhotoPrism

PhotoPrism is a photo library for your own pictures and videos. It reads the date, camera and location in each file, puts places on a map, recognizes faces and tags what's in each picture with models that run on your server, so you can search your photos without a cloud service. This template runs PhotoPrism's free Community Edition from its official Docker image, with MariaDB as its database.

## What gets deployed

- **photoprism** (`photoprism/photoprism:261029`) on port `2342`, public, with PhotoPrism's own `/api/v1/status` check. Its built-in HTTPS is off, since Ployz serves the address over HTTPS, and its site URL is the service's public address.
- **photoprism-originals** volume (20 GB) at `/photoprism/originals`: your photos and videos.
- **photoprism-storage** volume (10 GB) at `/photoprism/storage`: thumbnails, YAML sidecar files, the cache, settings and PhotoPrism's daily database and album backups.
- **mariadb** from the shared `mariadb()` block, with the `photoprism` database, a generated root password and the server settings from PhotoPrism's own compose file.

PhotoPrism publishes dated release tags such as `261029` (29 October 2026) and no major or minor tracks, so the template pins one and moves to new releases in template updates.

## Inputs

- **Admin password** (secret, 8 to 72 characters): the password of PhotoPrism's `admin` account. PhotoPrism sets it on the first start only while the account has no password, so a password you change later in PhotoPrism survives every deploy.

## First run

1. Open your PhotoPrism address, shown on the photoprism service in the Ployz dashboard, and sign in as `admin` with the password you chose.
2. Open the menu (⋮) at the top right, choose **Upload…** and upload a few photos. They show up in **Search** within a minute.
3. Pictures with no camera details wait under **Review**; choose ✓ to add one to your library.
4. Search for what's in a picture, such as `dog`, or open **Places** for the map.

## Logins

PhotoPrism keeps its own login, which share links and WebDAV apps such as PhotoSync rely on, so there's no Ployz login in front of it. PhotoPrism trusts `X-Forwarded-For` only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends, so its limit on failed sign-ins counts each visitor apart instead of locking everyone out at once. A cluster enrolled on another private network needs its range added to `PHOTOPRISM_TRUSTED_PROXY` on the photoprism service. The Community Edition has one admin account and no page for more users; share albums with links instead. It sends no email and has no password reset, so keep the admin password in a password manager.

## Storage

Ployz gives services volumes, not folders on the server's own disk, so your photos live on the `photoprism-originals` volume. Upload them from PhotoPrism's web page (ZIP archives are unpacked), or over WebDAV at `https://<your address>/originals/`. Grow a volume in the dashboard under its **Settings** → **Storage limit** → **Grow**.

## Links

- [PhotoPrism documentation](https://docs.photoprism.app)
- [PhotoPrism on GitHub](https://github.com/photoprism/photoprism)
- [Syncing with PhotoSync over WebDAV](https://docs.photoprism.app/user-guide/sync/mobile-devices/)
