# Matomo

Matomo (formerly Piwik) is open-source web analytics: pageviews, visitors, referrers, goals, ecommerce and events, with a real-time visitor log and dashboards, on a database you own. This template self-hosts Matomo On-Premise with MariaDB.

## What gets deployed

- **matomo** (`matomo:6-apache`, the official image), public on port `80`. It serves the Matomo UI and the tracking endpoint your sites send visits to, and its health check loads Matomo's front page, which fails when Matomo can't reach its database.
  - Matomo's code comes from the image on every deploy, so a deploy picks up the newest Matomo 6 release. On start, the service runs `core:update` to upgrade the database when the code is newer.
  - It runs `core:archive` every hour in the background to build reports for every website.
  - The `matomo-data` volume (5 GB) holds `config.ini.php`, plugins installed from the Marketplace, the geolocation database and a custom logo.
  - A `settings` config adds `common.config.ini.php`, which tells Matomo it's served over https and reads the visitor's IP address from the `X-Forwarded-For` header Ployz sets.
- **mariadb**: MariaDB from the shared `mariadb()` block, with the `matomo` database and a generated root password. It holds every visit and report.

## First run

Open the matomo service's address once the deploy finishes. Matomo opens on its install wizard:

1. Choose **Next** through **Welcome** and **System Check**.
2. **Database Setup** is filled in from the mariadb service (the password shows as stars). Choose **Next**, then **Next** again after Matomo creates its tables.
3. Create your **Superuser**: the username, password and email you sign in with.
4. **Set up a Website**: its name, address and time zone.
5. Copy the **JavaScript Tracking Code** into your site's `<head>`, then choose **Next** and **Continue to Matomo**, and sign in.

Until you finish the wizard, anyone with the address can, so do it right after the deploy. Matomo keeps its own users, so there's no Ployz login in front of it, and your sites' visitors reach its tracking endpoint without one.

## Email

Until you set a mail server, Matomo's password resets, invitations and scheduled reports fail to send; Matomo doesn't write their links to its logs. Set your SMTP server under **Administration** → **System** → **General settings** → **Email server settings**.

## Links

- [Matomo documentation](https://matomo.org/docs/)
- [Matomo on GitHub](https://github.com/matomo-org/matomo)
- [The official Docker image](https://github.com/matomo-org/docker)
