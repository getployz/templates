# ntfy

ntfy (pronounced "notify") is a simple HTTP-based push notification service: a script, cron job, backup tool or app sends a message to a topic with a plain `curl` request, and your phone, desktop or browser shows it instantly. It's the open-source, self-hosted alternative to Pushover, Gotify and paid ntfy.sh plans. This template self-hosts ntfy from the official Docker image as a private server: anonymous visitors can't publish or subscribe, your admin account is ready at first start, and apps send with access tokens.

## What gets deployed

- **ntfy** (`binwiederhier/ntfy:v2`, running `ntfy serve`) on port `80`, public, with ntfy's own `/v1/health` check. It's set up the way ntfy's docs recommend for a private server behind a reverse proxy:
  - `base-url` is your https address, so attachment links and the web app use it;
  - `behind-proxy` is on, so ntfy rate-limits each visitor by their own address instead of the proxy's;
  - `auth-default-access` is `deny-all` and the web app asks for a sign-in, so no topic is readable or writable without an account or token;
  - `upstream-base-url` is `https://ntfy.sh`, for instant notifications on iPhone (see below).
- **ntfy-data** volume (5 GB) at `/var/lib/ntfy` for the message cache (`cache.db`), users and access tokens (`user.db`) and attachments.

ntfy's WebSocket, JSON-stream and server-sent-event subscriptions all go through Ployz's https proxy, so the phone apps and the web app get messages live.

When ntfy ships a newer 2.x release, the ntfy service's panel in the dashboard shows it under **Latest**. A **Redeploy** keeps the image it ran; to update, choose the newer image under **Container image** on the ntfy service and deploy.

## Install

In the Ployz dashboard, choose **Create**, pick ntfy from the templates, fill in the **Admin username** (default `admin`) and **Admin password** (8 to 72 bytes; accented letters and emoji count as more than one), then **Stage template** and **Deploy**.

The admin account comes from those fields, stored as `NTFY_ADMIN_USER` and `NTFY_ADMIN_PASSWORD` on the ntfy service. Each time ntfy starts, it hashes the password and provisions the admin from them, so a restart or redeploy never leaves the server open or without its admin. ntfy's web app shows this account as provisioned and can't change its password; to change it, set a new `NTFY_ADMIN_PASSWORD` in the dashboard and deploy. Your access tokens keep working.

## First sign-in

1. Open your ntfy address from the ntfy service in the Ployz dashboard and sign in with your admin username and password.
2. Choose **Subscribe to topic**, enter a topic such as `alerts`, and choose **Subscribe**.
3. Open **Account** → **Access tokens** → **Create access token** and copy the token.
4. Publish from any computer:

   ```bash
   curl -H "Authorization: Bearer tk_yourtoken" -d "Backup finished" https://your-ntfy-address/alerts
   ```

   The message shows up in the web app straight away. Without a token, ntfy answers `403 Forbidden`.

## Attachments

Publishing an attachment needs a token, and topics stay private, but ntfy serves each attachment at an unguessable `/file/<id>` link that works without signing in, like a private share link, until it expires after 3 hours. With the iOS relay on, ntfy.sh sees message IDs, which are part of those links. Send sensitive files only where that is acceptable, or set `NTFY_ATTACHMENT_CACHE_DIR` to an empty value on the ntfy service to turn attachments off.

There's no Ployz login in front of ntfy: phones, scripts and other apps have to reach it directly, and they sign in with ntfy's own accounts and tokens.

## Phone apps

- **Android** (Google Play or F-Droid): under **Settings** → **Manage users** → **Add user**, enter your address, username and password. Then subscribe to a topic with **Use another server** and your address. The app keeps its own connection to your server, so messages don't go through Google.
- **iOS**: add the same user under **Settings** → **Users** and subscribe the same way. Apple only lets apps be woken by its own push service, and the App Store ntfy app is woken through ntfy.sh. With `upstream-base-url` set, your server sends ntfy.sh a wake-up holding just the message ID and a hash of the topic address, never the message text, and the app then fetches the message from your server. To keep every request on your server, delete `NTFY_UPSTREAM_BASE_URL` on the ntfy service and deploy; iOS then delivers late.

## Sending from other apps

Uptime Kuma, Home Assistant, Grafana, Healthchecks, Watchtower, Proxmox and many more can send to ntfy. Give them your address, the topic and an access token. An app that only takes a username and password can send the token as the password with an empty username.

## Users and permissions

The template creates one admin, who can read and write every topic. One access token per app or device is usually all you need: each has a label and an optional expiry, and you can revoke it without touching the others. ntfy manages more users and per-topic permissions from its command line or with password hashes in its config ([access control](https://docs.ntfy.sh/config/#access-control)), not from the web app.

## Configuration

ntfy reads every `server.yml` option from a variable named `NTFY_<OPTION>`, such as `NTFY_CACHE_DURATION` set to `24h` or `NTFY_ATTACHMENT_FILE_SIZE_LIMIT` set to `50M`. Add it on the ntfy service in the dashboard and deploy. Sending notifications as email needs the `NTFY_SMTP_SENDER_*` settings for your mail server; publishing by email is a separate inbound SMTP listener (`NTFY_SMTP_SERVER_*`), which Ployz doesn't expose. See ntfy's [configuration reference](https://docs.ntfy.sh/config/#config-options).

## Links

- [ntfy documentation](https://docs.ntfy.sh)
- [Publishing messages](https://docs.ntfy.sh/publish/)
- [ntfy on GitHub](https://github.com/binwiederhier/ntfy)
- [ntfy on Docker Hub](https://hub.docker.com/r/binwiederhier/ntfy)
