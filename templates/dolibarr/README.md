# Dolibarr

Dolibarr ERP & CRM is an open-source business suite for freelancers, small businesses and associations: customers and suppliers, quotes, orders, invoices and payments, products and stock, projects, HR, point of sale, manufacturing and bookkeeping, each a module you switch on when you need it. This template runs Dolibarr 24 on MariaDB.

## What gets deployed

- **dolibarr** (`dolibarr/dolibarr:24`), Dolibarr's official image, on port `80`, public. On its first start it creates the database tables and your admin account; on later starts it writes Dolibarr's configuration from its variables. Its check loads the sign-in page, which reads the database, and keeps one cookie so the check doesn't add a session every 10 seconds.
- **cron** (`dolibarr/dolibarr:24`) runs Dolibarr's scheduled jobs every five minutes, such as recurring invoices and email reminders, as the first admin. The template switches on Dolibarr's **Scheduled jobs** module at install, with the key the cron service signs its runs with.
- **mariadb** (MariaDB) for customers, invoices, products and settings.

The `documents` volume (10 GB) holds generated PDFs, attached files and logos, and the `custom` volume (1 GB) holds modules you install from DoliStore. Both are shared by dolibarr and cron. The template generates `DOLI_INSTANCE_UNIQUE_ID`, which Dolibarr uses to encrypt saved passwords and keys, and `DOLI_CRON_KEY`, which the scheduler signs its runs with; keep both.

## Install

In the Ployz dashboard, choose **Create**, pick Dolibarr from the templates, and under **Customize** enter:

- **Admin login**: `admin` unless you change it.
- **Admin password**: at least 8 characters, with no spaces, `*`, `?` or `[`.

Then **Stage template** and **Deploy**. The first start creates the database, which takes two or three minutes.

## First sign-in

Open your Dolibarr address from the dolibarr service in the Ployz dashboard and sign in with the admin login and password you chose. Dolibarr opens on its setup page: set your company name and country under **Company/Organization**, then switch on the modules you use under **Modules/Applications**. The install values are used once, so change your password later in Dolibarr, from your name at the top right. Dolibarr keeps sign-ins inside the container, so each deploy signs everyone out; sign in again.

Dolibarr keeps its own accounts, so there's no Ployz login in front of it. There's no sign-up; the admin adds users under **Users & Groups**.

## Email

The template doesn't set up email, and the image has no mail program, so Dolibarr can't send invoices, reminders or password resets until you add a mail server under **Home** → **Setup** → **Emails** (method **SMTP/SMTPS socket library**). An unsent password-reset email isn't written to the logs.

## Updates

The template follows Dolibarr 24, so each deploy picks up its latest 24.0.x release. Dolibarr's image upgrades the database only while the documents volume has no `install.lock`, so the dolibarr service removes that file on each start: the image then compares versions, saves `backup-before-upgrade.sql` and runs Dolibarr's upgrade when the database is older, and locks again before the web server starts. The installer pages stay locked throughout, by an `install.lock` in the container itself.

## License

Dolibarr is open source under the [GNU GPL-3.0 or later](https://github.com/Dolibarr/dolibarr/blob/develop/COPYING).

## Links

- [Dolibarr](https://www.dolibarr.org)
- [Dolibarr wiki](https://wiki.dolibarr.org)
- [Dolibarr on GitHub](https://github.com/Dolibarr/dolibarr)
- [Dolibarr Docker image](https://github.com/Dolibarr/dolibarr-docker)
