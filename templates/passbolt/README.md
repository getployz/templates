# Passbolt

Passbolt is an open-source password manager built for teams. Every password is encrypted in your browser with OpenPGP before it reaches the server, and sharing a password with a colleague encrypts it again for their key. This template runs Passbolt Community Edition with MariaDB.

## What gets deployed

- **passbolt** (`passbolt/passbolt:5.19.0-1-ce-non-root`), exposed on port `8080` with the `/healthcheck/status.json` health check.
- **passbolt-mariadb**, the MariaDB database, wired over private networking.
- **passbolt-gpg** and **passbolt-jwt** volumes (1 GB each) for the server's OpenPGP key and the keys that sign the mobile apps' sessions, which Passbolt makes on its first start. **passbolt-mariadb-data** holds the database.

## Install

In the Ployz dashboard, choose **Create**, pick Passbolt from the templates, fill in the inputs, then **Stage template** and **Deploy**.

Passbolt invites everyone by email, the first admin included, so the template asks for:

- the first admin's email, first name and last name;
- your SMTP server, port, username, password and sender address. Any SMTP service works, such as Resend, Brevo, Postmark, Mailgun or Amazon SES.

## First run

Passbolt's Docker image installs itself with no admin, and upstream's guide makes the first one with a command in the container. This template does that for you: once Passbolt is up, it registers the admin from your inputs, and Passbolt emails them a **Welcome to passbolt** message within a minute or two. The setup link is never written to the logs.

1. Open the link in the email. Passbolt asks you to install its browser extension for Chrome, Firefox, Edge, Brave or Safari, then to choose a passphrase.
2. Download your recovery kit when Passbolt offers it and keep it safe. Your passphrase and that private key are the only way into your account: nobody, Ployz included, can reset them.
3. Pick a security token, the colours and letters Passbolt shows you on every sign-in, then add your first password.

No email? Check your SMTP inputs in the passbolt service's Variables, deploy, then open `https://<your Passbolt address>/users/recover`, enter the admin email, accept the terms and choose **Next**: Passbolt emails a new setup link to a user who hasn't finished setup.

## Email

The template turns on STARTTLS (`EMAIL_TRANSPORT_DEFAULT_TLS=true`), which port 587 needs. For a server on port 465, set `EMAIL_TRANSPORT_DEFAULT_HOST` to `ssl://` followed by your SMTP host and delete `EMAIL_TRANSPORT_DEFAULT_TLS`; for a server with no encryption, only delete `EMAIL_TRANSPORT_DEFAULT_TLS`. As an admin you can also change the mail settings in Passbolt under **Administration** → **Email server**, which then win over the variables.

## Keys and backups

Passbolt makes its server OpenPGP key on the first start and keeps it on the passbolt-gpg volume. Keep Ployz backups of passbolt-gpg and passbolt-mariadb-data together: every browser extension checks the server key on each sign-in, so a database restored without its key makes everyone recover their account.

## Install via CLI

```bash
ployz template install passbolt
ployz deploy
```

Upstream: [passbolt.com](https://www.passbolt.com), [source](https://github.com/passbolt/passbolt_api), [Docker install guide](https://www.passbolt.com/docs/hosting/install/ce/docker/).
