# Leantime

Leantime is open-source project management built for people who aren't project managers: projects with To-Dos as a kanban board, table or list, milestones on a timeline, goals, idea boards, a wiki and timesheets. This template runs Leantime with MariaDB, Redis and an S3 store.

## What gets deployed

- **leantime** (`leantime/leantime`) on port `8080`, public, with Leantime's `/health` check, which also asks the database. It keeps nothing on disk.
- **mariadb** for projects, tasks, comments, timesheets, users and settings.
- **redis** for sessions and cache, so a redeploy doesn't sign anyone out.
- **s3**, a RustFS store for uploaded files, avatars and the company logo. It has a public address because Leantime shows the logo through a time-limited link to it; every other file is checked and served by Leantime.

The template generates `LEAN_SESSION_PASSWORD`, which signs sessions and encrypts stored secrets such as API keys. Keep it.

## First sign-in

Open your Leantime address from the leantime service in the Ployz dashboard. Leantime opens on its installer: enter your email, name and company, choose **Install**, then set your password and a few display preferences. That account owns the Leantime. The installer is open to whoever reaches the address first, so finish it right after the deploy.

Leantime keeps its own accounts, so there's no Ployz login in front of it, and there's no open sign-up: the owner adds people under **Company** → **User Management** → **Add User**. Without a mail server, open the new user there and choose **Copy Invitation Link** to send the invite yourself.

## Your first project

Leantime starts you in **My Project** with a Getting Started checklist. Create your own under **Projects** → **Start something new**, then open **To-Dos**, add one with **New** → **Add To-Do**, and drag it across the kanban board.

## Email

Without a mail server, invitations, password resets and notifications aren't sent, and Leantime only logs that the send failed, never the link. To send mail, add `LEAN_EMAIL_USE_SMTP=true`, `LEAN_EMAIL_SMTP_HOSTS`, `LEAN_EMAIL_SMTP_PORT`, `LEAN_EMAIL_SMTP_USERNAME`, a Sealed `LEAN_EMAIL_SMTP_PASSWORD` and `LEAN_EMAIL_RETURN` to the leantime service and deploy. `LEAN_EMAIL_SMTP_SECURE` takes `tls` (port 587) or `ssl` (port 465).

## Good to know

- Leantime logs to the service's logs, at error level.
- Marketplace plugins install into Leantime's own files, which aren't kept across deploys.

## Links

- [Leantime documentation](https://docs.leantime.io)
- [Leantime Docker image](https://github.com/Leantime/docker-leantime)
- [Leantime on GitHub](https://github.com/Leantime/leantime)
