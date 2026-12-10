# Gitea

Gitea is a lightweight, open-source Git service: repositories with a web code browser, pull requests and reviews, issues, wikis, releases, a package registry, organizations and Gitea Actions for CI. This template self-hosts Gitea from its official rootless Docker image on PostgreSQL, as a GitHub alternative that you run on your own server.

## What gets deployed

- **gitea** (`docker.gitea.com/gitea:28-rootless`) on port `3000`, public, with Gitea's own `/api/healthz` check, which also checks the database. Git repositories, LFS files, attachments, avatars, packages and Gitea's `app.ini` are on the `gitea-data` volume (20 GB) at `/var/lib/gitea`.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, issues, pull requests and settings, with the database user `gitea` and a generated password.

Gitea reads its settings from `GITEA__section__KEY` variables on the gitea service. The template sets the root URL to your HTTPS address, generates the secret key, internal token and JWT secrets, and locks the web installer, so a public address never shows Gitea's setup page. Sessions are kept in the database, so a deploy doesn't sign anyone out.

## Install

In the Ployz dashboard, choose **Create**, pick Gitea from the templates, fill in the **Admin username**, **Admin email** and **Admin password** (at least 8 characters), then **Stage template** and **Deploy**.

The first deploy sets up the database and creates your admin account from those fields. Later deploys see that an admin exists and leave it alone, so changing the fields afterwards changes nothing in Gitea. Change your password in Gitea under your avatar → **Settings** → **Account** instead.

## First sign-in

Open your Gitea address from the gitea service in the Ployz dashboard, choose **Sign In** and sign in with the admin username and password. Create a repository with **+** → **New Repository**.

Sign-up is closed. Add people from your avatar → **Site Administration** → **User Accounts** → **Create User Account**. Gitea keeps its own accounts, so there's no Ployz login in front of it, and public repositories stay readable by anyone with the address.

## Clone and push over HTTPS

Ployz gives Gitea an HTTPS address but no raw TCP port, so **SSH isn't available**: Gitea's SSH server is off, and repository pages show only the HTTPS clone address. To push:

1. In Gitea, open your avatar → **Settings** → **Applications**, name a new access token, set **repository** to **Read and Write**, and choose **Generate Token**. Copy it; Gitea shows it once.
2. Copy the HTTPS address under **Code** on the repository page and push to it. When Git asks, give your Gitea username and the token as the password, or save it with your Git credential helper.

Git LFS works over the same address.

## Gitea Actions

Actions is on: repositories get an **Actions** tab, and **Site Administration** → **Actions** → **Runners** → **Create new Runner** shows a registration token. Workflows run on a runner (`act_runner`), which this template doesn't include. Run one on any machine with Docker and register it with that token and your Gitea address.

## Email

The template doesn't set up email, so Gitea sends no notifications, and **Forgot password** says account recovery is off. Add the `GITEA__mailer__*` settings (`ENABLED`, `PROTOCOL`, `SMTP_ADDR`, `SMTP_PORT`, `USER`, `PASSWD`, `FROM`) to the gitea service and deploy to turn it on.

## Links

- [Gitea documentation](https://docs.gitea.com)
- [Installing Gitea with Docker (rootless)](https://docs.gitea.com/installation/install-with-docker-rootless)
- [Gitea configuration cheat sheet](https://docs.gitea.com/administration/config-cheat-sheet)
- [Gitea on GitHub](https://github.com/go-gitea/gitea)
