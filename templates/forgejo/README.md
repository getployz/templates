# Forgejo

Forgejo is a self-hosted Git forge, a GitHub alternative you run yourself: repositories, pull requests with code review, issues, wikis, releases, a package registry and built-in CI (Forgejo Actions). It's a community-run fork of Gitea, developed on Codeberg under the umbrella of the non-profit Codeberg e.V., and licensed GPL. This template self-hosts Forgejo's long-term-support release from the official container image on PostgreSQL, with no setup wizard and your admin account ready.

## What gets deployed

- **forgejo** (`codeberg.org/forgejo/forgejo:15-rootless`) on port `3000`, public, with Forgejo's own `/api/healthz` check, which also checks the database. Its root URL is your HTTPS address, its secret key, internal token and JWT secrets are generated at install, and the web installer is locked. Git repositories, Git LFS files, attachments, avatars and packages are on the `forgejo-data` volume at `/var/lib/gitea`.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, issues, pull requests and settings, with a generated password.

Forgejo 15 is an LTS release, supported until July 2027. When Forgejo ships a newer 15.x release, the forgejo service's panel in the dashboard shows it under **Latest**. A **Redeploy** keeps the image it ran; to update, set **Container image** on the forgejo service to that release's tag and deploy it.

## Install

In the Ployz dashboard, choose **Create**, pick Forgejo from the templates, fill in the **Admin username** (Forgejo reserves `admin`), **Admin email** and **Admin password**, then **Stage template** and **Deploy**.

Before Forgejo starts, the deploy migrates the database and, if Forgejo has no admin yet, creates yours from those fields. Later deploys see the admin and leave it alone, so changing the fields afterwards changes nothing in Forgejo. Change your password in Forgejo under your avatar → **Settings** → **Account**.

## First sign-in

Open your Forgejo address from the forgejo service in the Ployz dashboard, choose **Sign in** and use your admin username and password. Create a repository with **+** → **New repository**.

Forgejo keeps its own users and passwords, and Git clients sign in with them too, so there's no Ployz login in front of it. Public repositories stay readable without an account, as on Codeberg; set them private when you create them if they shouldn't be. Self-registration is off: add people under **Site administration** → **User accounts**, or set `FORGEJO__service__DISABLE_REGISTRATION` to `false` on the forgejo service to let anyone sign up.

## Git over HTTPS, not SSH

Git over SSH needs its own TCP port, which Ployz doesn't publish, so SSH is off and Forgejo shows only HTTPS clone addresses. To push:

1. In Forgejo, open your avatar → **Settings** → **Applications** → **New access token**, set **repository** to **Read and write**, and choose **Generate token**.
2. Copy the HTTPS address from the repository page and push to it, signing in with your username and the token as the password.

## Email

The template doesn't set up email, so notifications and **Forgot password** emails aren't sent. Add `FORGEJO__mailer__ENABLED=true` and the `FORGEJO__mailer__*` settings for your SMTP server (protocol, address, port, user, password, from address) as variables on the forgejo service and deploy.

## Configuration

Forgejo reads any `app.ini` setting from a variable named `FORGEJO__<section>__<KEY>`, such as `FORGEJO__repository__DEFAULT_PRIVATE` set to `private`. Add it on the forgejo service in the dashboard and deploy. See Forgejo's [configuration cheat sheet](https://forgejo.org/docs/latest/admin/config-cheat-sheet/).

## Forgejo Actions

Actions is on, but workflows run only on a connected Forgejo Runner, which this template doesn't include. Register one under **Site administration** → **Actions** → **Runners**.

## Links

- [Forgejo documentation](https://forgejo.org/docs/latest/)
- [Forgejo on Codeberg](https://codeberg.org/forgejo/forgejo)
- [Forgejo container images](https://forgejo.org/docs/latest/admin/installation/docker/)
- [Release schedule and LTS](https://forgejo.org/docs/latest/admin/release-schedule/)
