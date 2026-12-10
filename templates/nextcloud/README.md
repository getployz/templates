# Nextcloud

Nextcloud is an open-source file sync and sharing platform, a self-hosted alternative to Google Drive and Dropbox. Keep your files on your own server and reach them from the web, the desktop and mobile apps, or any WebDAV client, with sharing links, version history, and apps for calendars, contacts and office documents. This template runs the official Nextcloud image on PostgreSQL and Redis, with background jobs and https set up.

## What gets deployed

- **nextcloud** (`nextcloud:35-apache`, Apache with PHP) on port `80`, public. Its check reads Nextcloud's `/status.php` and passes once Nextcloud is installed and its database is up to date. Its code, config, apps and, in the default variant, your files live on the `nextcloud-data` volume (15 GB, or 3 GB with S3 primary storage). The same container runs the image's own `/cron.sh`, which runs Nextcloud's background jobs every 5 minutes, the cron mode Nextcloud recommends.
- **nextcloud-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for Nextcloud's database. Nextcloud creates its own database user on install.
- **nextcloud-redis** (`redis:8.2`) for transactional file locking, the shared cache and PHP sessions.
- **nextcloud-s3** (`chrislusf/seaweedfs`), only with **S3 primary storage**: a private S3-compatible store with a `nextcloud` bucket, 15 GB.

## Variants

Pick one when you add the template, before the first deploy. Nextcloud can't move between them later.

- **Local volume** (default): files are plain files on the Nextcloud volume, as in Nextcloud's own default install. It's the simplest setup, files stay readable on disk, and every Nextcloud feature works with it. Grow the volume from its **Settings** when it fills up.
- **S3 primary storage**: Nextcloud keeps every file as an object in the bundled S3 store and only its code and config on its volume. Storage grows on its own volume, apart from the app. Files in the bucket are named by ID (`urn:oid:…`), not by path, so you reach them only through Nextcloud.

## Install

In the Ployz dashboard, choose **Create**, pick Nextcloud from the templates, pick a variant, and set the **Admin username** (default `admin`) and **Admin password**. The username takes letters, digits, spaces and `_ . @ - '`. Then **Stage template** and **Deploy**. On the first deploy, Nextcloud installs itself with that account before it starts, which takes a minute or two.

## First sign-in

Open your Nextcloud address from the nextcloud service in the Ployz dashboard and sign in with the admin username and password you set. Nextcloud keeps its own accounts, so there's no Ployz login in front of it. The admin password is used only for the install: change it later in Nextcloud under **Personal settings** → **Security**.

From there:

- Upload files from **Files**, or drag them into the browser window.
- Install the [desktop and mobile apps](https://nextcloud.com/install/#install-clients), enter your Nextcloud address, and approve the sign-in in the browser.
- For any other WebDAV client, connect to `https://<your address>/remote.php/dav/files/<username>/` with an app password from **Personal settings** → **Security** → **Devices & sessions**.
- Add people under **Accounts**, and add apps such as Calendar, Contacts and Notes from **Apps**.

## Behind Ployz's https

Ployz serves Nextcloud over https and proxies it over the private network. The template sets what Nextcloud's admin overview checks for:

- `OVERWRITEHOST`, `OVERWRITEPROTOCOL=https` and `OVERWRITECLIURL` from the service's public domain, so Nextcloud builds every link and redirect for that address and trusts it, including a custom domain you add later;
- `TRUSTED_PROXIES` covering private addresses, so Nextcloud reads each visitor's own address from Ployz's proxy for its brute-force protection and logs. Any service on your private network can send that header too, which only affects the address Nextcloud records;
- an HSTS header, added to Nextcloud's `.htaccess` on every start;
- a maintenance window (01:00 UTC) for heavy background jobs;
- after the install and after each upgrade, Nextcloud's own `db:add-missing-indices` and `maintenance:repair --include-expensive`.

These run from Nextcloud's [entrypoint hooks](https://github.com/nextcloud/docker#auto-configuration-via-hook-folders), in the `nextcloud-hooks` config.

## Backups

The `nextcloud-data` volume and the databases are ordinary volumes, so Ployz backs them up to your bucket once you add one under **Organization** → **Backups**. With S3 primary storage, the files are on the `nextcloud-s3-data` volume.

## Email

The template doesn't set up email. Add your SMTP server in Nextcloud under **Administration settings** → **Basic settings** → **Email server**, then use **Send email** to test it. Password resets and share notifications need it.

## License

Nextcloud Server is open source under the [AGPL-3.0](https://github.com/nextcloud/server/blob/master/COPYING).

## Links

- [Nextcloud admin manual](https://docs.nextcloud.com/server/latest/admin_manual/)
- [Nextcloud Docker image](https://github.com/nextcloud/docker)
- [Nextcloud on GitHub](https://github.com/nextcloud/server)
