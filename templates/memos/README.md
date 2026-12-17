# Memos

Memos is a lightweight note-taking app: type a thought, a link or a snippet into one box, in Markdown, and it lands in a timeline you can search, tag and browse by day. Memos can be private, shared with members or public, and every one is reachable through Memos's REST API. This template self-hosts Memos on PostgreSQL, with attachments in S3.

## What gets deployed

- **memos** (`ghcr.io/usememos/memos:26.11`) on port `5230`, public, with Memos's `/healthz` check, which passes once the database answers. It keeps nothing on disk.
- **postgres** (PostgreSQL) for memos, tags, users and settings.
- **s3** (SeaweedFS), private, with a `memos` bucket for attachments. A config file the template mounts at `/etc/memos/config` makes it Memos's default storage at every start, so **Settings** → **Storage** shows it as managed by configuration. Memos serves the files itself, so the bucket needs no public address.

## First sign-in

Open your Memos address from the memos service in the Ployz dashboard. A new Memos opens on **Set up your instance**, and whoever fills it in becomes the admin, so create the admin account right after the deploy. Memos keeps its own accounts, so there's no Ployz login in front of it.

After the admin, anyone with the address can make a normal account. Tick **Disallow user registration** under **Settings** → **System** if you'd rather add people yourself under **Settings** → **Member**. Memos are private by default; ones you make **Public** can be read by signed-out visitors while **Allow public access** is on.

## API

Create a token under **Settings** → **Access Tokens** and send it as `Authorization: Bearer <token>` to `https://<your address>/api/…`, for example `GET /api/memos` to list memos or `POST /api/memos` with `{"content": "…"}` to add one. Memos 26.10 moved the REST API from `/api/v1` to `/api`; see the [API changelog](https://github.com/usememos/memos/blob/main/proto/api/CHANGELOG.md).

## Email

Memos has no password-reset email. An admin sets a new password for a member by editing them under **Settings** → **Member**. Memos can email comment and mention notifications once an admin enters an SMTP server under **Settings** → **Notifications**.

## Links

- [Memos documentation](https://usememos.com/docs)
- [Memos on GitHub](https://github.com/usememos/memos)
