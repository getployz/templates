# Seafile

Seafile is an open-source file sync and sharing server: libraries that the desktop and mobile clients keep in sync, version history, share links and encrypted libraries. This template runs Seafile Community Edition 14.0 on MySQL and Redis, with your files on a volume.

## What gets deployed

- **seafile** (`seafileltd/seafile-mc:14.0-latest`) exposed on port `80`, with its own sign-in. It serves the web interface, the sync file server (`/seafhttp`) and the API on one address.
- **seafile-data** volume (20 GB) for `/shared`: file blocks and Seafile's settings. Seafile's own logs go to the service's logs in the dashboard.
- **mysql** (MySQL 9.7) with Seafile's three databases, `ccnet_db`, `seafile_db` and `seahub_db`, which Seafile creates on its first start with its own generated MySQL user.
- **redis** as Seafile's cache.

## First sign-in

Enter the admin email and password when you add the template. Seafile creates that account on its first start, a minute or two after MySQL is up. Open the address on the seafile service and sign in with them. The two values are read only on that first start; change the password later inside Seafile.

Seafile keeps its own accounts, so there's no Ployz login in front of it: the desktop and mobile clients sign in to the same address. Sign-up is off, and the admin adds people under **System Admin** → **Users**.

## Sync a folder

Install the Seafile client from [seafile.com/en/download](https://www.seafile.com/en/download/), add an account with your Seafile address (with `https://`), email and password, and choose **Sync this library**.

## Email

The template doesn't set up email. Seafile then sends nothing and logs no reset links, and the admin resets forgotten passwords under **System Admin** → **Users**.

## Not included

SeaDoc (Seafile's collaborative document editor) and the notification server are off. Full-text search and S3 storage are Professional Edition features.

## Links

- [Seafile admin manual](https://manual.seafile.com/latest/)
- [Seafile server source](https://github.com/haiwen/seafile-server)
