# GLPI

GLPI is an open-source IT service management tool: a help desk where people report problems and ask for things, technicians work them as tickets with SLAs, and everything IT looks after (computers, software, licenses, contracts, suppliers) sits in an inventory linked to those tickets. This template runs GLPI's official image on MariaDB.

## What gets deployed

- **glpi** (`glpi/glpi:12.0`) on port `80`, public. It runs Apache with GLPI and a worker that runs GLPI's automatic actions, such as sending queued emails and collecting new ones, in the background whether or not anyone has GLPI open. Uploaded documents, plugins, logs and GLPI's configuration, including the key that encrypts the passwords it saves, are on the `glpi-data` volume (10 GB). Its check asks GLPI's status page whether the database answers.
- **mariadb** (`mariadb:12.3`) for tickets, assets, users and settings.

Before each deploy, a step in the glpi service installs GLPI's database on the first deploy and updates it after a new GLPI release, so the service starts on a ready database.

## Install

In the Ployz dashboard, choose **Create**, pick GLPI from the templates, enter the admin password, then **Stage template** and **Deploy**. The first deploy creates the database, which takes about a minute.

## First sign-in

Open your GLPI address from the glpi service in the Ployz dashboard and sign in as **glpi** with the admin password you chose. That account is GLPI's super-admin. A fresh GLPI also creates the accounts tech, normal and post-only, each with its name as the password; the template turns them off on the first deploy. The admin password is set only on the first deploy, so change it later in GLPI under **My settings**.

GLPI keeps its own accounts, so there's no Ployz login in front of it. There's no sign-up: create accounts under **Administration** → **Users**, or connect your directory under **Setup** → **Authentication**.

## Email

GLPI sends no email until you turn on **Enable notifications** and **Enable email notifications** under **Setup** → **Notifications** and enter your mail server in **Email notifications configuration**. Until then the sign-in page doesn't offer **Forgot Password?**. GLPI's logs name the recipient and subject of each email it sends, never its content, so a password-reset link never lands in them. Each deploy sets GLPI's **URL of the application** (`url_base`) to the glpi service's address, so links in its emails follow a domain you add.

## License

GLPI is open source under the [GNU GPL-3.0 or later](https://github.com/glpi-project/glpi/blob/main/LICENSE).

## Links

- [GLPI](https://glpi-project.org)
- [GLPI user documentation](https://glpi-user-documentation.readthedocs.io)
- [GLPI on GitHub](https://github.com/glpi-project/glpi)
- [glpi-project/docker-images](https://github.com/glpi-project/docker-images)
