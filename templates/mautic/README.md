# Mautic

Mautic is an open-source marketing automation platform: contacts and companies, segments, email campaigns, landing pages, forms, website tracking, lead scoring and multi-step campaigns. This template runs Mautic 7 from its official image on MySQL, split into the three roles Mautic's own Docker setup uses.

## What gets deployed

- **mautic** (`mautic/mautic:7-apache`) on port `80`, public, with Mautic's sign-in page as its health check. Its pre-deploy step creates Mautic's database and your admin account on the first deploy, and runs Mautic's migrations on every deploy after that.
- **cron** runs Mautic's scheduled jobs: segment updates every 15 minutes, then campaign updates and campaign actions.
- **worker** sends queued emails and records page and email hits. The queue is in MySQL. Its config restarts each queue consumer every minute, so it picks up mail settings saved in Mautic without a restart.
- **mysql** for contacts, campaigns, emails, pages, forms and the queue.
- Volumes: **mautic-config** (1 GB), Mautic's settings file, shared by all three Mautic services; **mautic-files** (5 GB), uploaded assets, shared by mautic and worker; **mautic-images** (5 GB), images from the builders.

## Install

In the Ployz dashboard, choose **Create**, pick Mautic from the templates, enter the admin email and password you want to sign in with, then **Stage template** and **Deploy**.

## First run

1. Open your Mautic address from the mautic service in the Ployz dashboard and sign in with the admin email and password you chose. The admin's username is `admin`, and either works.
2. Set up email under the cog → **Configuration** → **Email Settings** (see [Email](#email)).
3. Add contacts, build a segment, and send a segment email or start a campaign.

Mautic keeps its own accounts, so there's no Ployz login in front of it. Its tracking script, landing pages, forms, unsubscribe links and API are reached by your visitors and contacts at the same address.

## Email

The template doesn't set up email, so every send fails until you set your mail provider under the cog → **Configuration** → **Email Settings**, including **Forgot your password?**. A failed send writes only the connection error to Mautic's own log file, not the email or its reset link. Mautic saves the settings on the `mautic-config` volume, so they stay through deploys, and the worker uses them within a minute.

## Settings and your own domain

Mautic's **Configuration** page writes `config/local.php` on the `mautic-config` volume. Sessions live in the mautic container, so a deploy signs everyone out unless they chose **Keep me logged in**. The template sets the site URL from the mautic service's first domain on every deploy (`MAUTIC_SITE_URL`), so adding your own domain moves tracking scripts and email links to it.

## Links

- [Mautic documentation](https://docs.mautic.org)
- [Mautic's Docker image](https://github.com/mautic/docker-mautic)
- [Mautic on GitHub](https://github.com/mautic/mautic)
