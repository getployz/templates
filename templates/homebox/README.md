# HomeBox

[HomeBox](https://homebox.software) is an open-source inventory for your home: list what you own and where it lives, attach photos, receipts and manuals, track warranties and maintenance, and print QR labels for boxes and shelves. This template self-hosts it on PostgreSQL, with files in S3.

## What gets deployed

- **homebox** (`ghcr.io/sysadminsmedia/homebox`, the rootless image) on port `7745`, public, with HomeBox's `/api/v1/status` check. It migrates its database on every start and keeps nothing on disk. `HBOX_AUTH_API_KEY_PEPPER`, which HomeBox hashes API keys with, is generated at install.
- **postgres** (PostgreSQL) with the `homebox` database, for items, locations, tags, users and settings.
- **s3** (RustFS), private, with a `homebox` bucket for photos, receipts and manuals. HomeBox serves the files itself, so the bucket needs no public address.

## First sign-in

Open your HomeBox address from the homebox service in the Ployz dashboard and choose **Register**. HomeBox keeps its own accounts, so there's no Ployz login in front of it. Each account that registers on its own gets a separate, empty collection; people who should share yours join with a link from **Collection** → **Invites** → **Create Invite**.

Registration stays open until you close it. Once everyone has joined, add the variable `HBOX_OPTIONS_ALLOW_REGISTRATION` = `false` to the homebox service and deploy. Invite links keep working.

## Email

HomeBox sends email only for password resets, and only with a mail server. The template sets none, so **Forgot your password?** accepts the request but sends nothing; HomeBox logs a warning that the mailer isn't set up, never a reset link. To turn it on, add `HBOX_MAILER_HOST`, `HBOX_MAILER_PORT`, `HBOX_MAILER_USERNAME`, `HBOX_MAILER_PASSWORD` (Sealed) and `HBOX_MAILER_FROM` to the homebox service and deploy.

## Links

- [HomeBox documentation](https://homebox.software/en/)
- [HomeBox on GitHub](https://github.com/sysadminsmedia/homebox)
- [Configuration reference](https://homebox.software/en/quick-start/configure/)
