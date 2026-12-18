# EspoCRM

EspoCRM is an open-source CRM for sales and support teams: leads, accounts, contacts, opportunities on a kanban pipeline, cases, calls, meetings and tasks on a shared calendar, and email inside the CRM. An admin can add fields, relationships and new record types from the browser. This template runs EspoCRM 10 on MariaDB.

## What gets deployed

- **espocrm** (`espocrm/espocrm:10`), EspoCRM's official image, on port `80`, public. On its first start it installs EspoCRM and creates your admin account; on later starts it upgrades the database to the image's version. Its check reads `/api/v1/Settings`, which answers only when EspoCRM can read its database.
- **daemon** (`espocrm/espocrm:10`) runs EspoCRM's daemon, which runs its scheduled jobs: fetching email, reminders, mass email and cleanup. It starts after espocrm is healthy.
- **mariadb** (MariaDB) for records, users and email.

The `data` volume (10 GB) holds EspoCRM's configuration, attachments and logs, and the `custom` volume (1 GB) server-side customizations and extensions; both are shared by espocrm and daemon. The `client-custom` volume (1 GB) holds browser-side customizations.

## Install

In the Ployz dashboard, choose **Create**, pick EspoCRM from the templates, and under **Customize** enter:

- **Admin username**: `admin` unless you change it.
- **Admin password**: at least 8 characters.

Then **Stage template** and **Deploy**. The first start creates the database, which takes about a minute.

## First sign-in

Open your EspoCRM address from the espocrm service in the Ployz dashboard and sign in with the admin username and password you chose. Set your time zone and date format on the **Locale** tab of **Administration** → **Settings**, and your currency under **Administration** → **Currency**, then create your first lead. The install values are used once, so change your password later in EspoCRM, from your name at the top right.

EspoCRM keeps its own accounts, so there's no Ployz login in front of it. There's no sign-up; the admin adds users under **Administration** → **Users**.

## Email

The template doesn't set up email, so EspoCRM can't send emails, reminders or password-recovery links until you add an SMTP server under **Administration** → **Outbound Emails**.

## Settings and updates

Settings you change in EspoCRM are saved on the `data` volume. Variables named `ESPOCRM_CONFIG_<NAME>` on the espocrm service are written into EspoCRM's configuration on each start, and win over the same setting changed in the browser; the template uses `ESPOCRM_CONFIG_SITE_URL` so links follow the service's domain.

The template follows EspoCRM 10, so each deploy picks up its latest 10.x release. Don't use EspoCRM's own **Administration** → **Upgrade** page: it writes into the container, which the next deploy replaces.

## License

EspoCRM is open source under the [GNU AGPL-3.0 or later](https://github.com/espocrm/espocrm/blob/master/LICENSE.txt), with the additional term that its interface keeps showing the "EspoCRM" name.

## Links

- [EspoCRM](https://www.espocrm.com)
- [EspoCRM documentation](https://docs.espocrm.com)
- [EspoCRM on GitHub](https://github.com/espocrm/espocrm)
- [EspoCRM Docker image](https://github.com/espocrm/espocrm-docker)
