# Snipe-IT

Snipe-IT is open-source IT asset management: it keeps track of your laptops, phones and servers, software licenses, accessories and consumables, who has each one and where it is. This template runs Snipe-IT with MariaDB.

## What gets deployed

- **snipe-it** (`snipe/snipe-it`) on port `80`, public: Snipe-IT's web app and API. It migrates the database each time it starts, and runs Snipe-IT's scheduled jobs (alerts, audit reminders, backups) in the same container. Its health check is `/health`, which also checks the database.
- **mariadb** for assets, people, licenses, settings and history.
- The **snipe-it-data** volume, mounted at `/var/lib/snipeit`, holds uploaded images and files, the keys the API signs tokens with, and Snipe-IT's own backups.

The template generates `APP_KEY`, which encrypts sessions and encrypted custom fields. Keep it: a new key signs everyone out and makes encrypted fields unreadable.

## Install

The install asks for one thing, the **time zone** Snipe-IT shows dates in and runs its scheduled jobs by, such as `Europe/Berlin`. It's `UTC` unless you change it.

## First sign-in

Open your Snipe-IT address, shown on the snipe-it service in the Ployz dashboard, once the deploy finishes. Snipe-IT opens on its **Pre-Flight** setup:

1. **Configuration Check** should be green on every line. Choose **Next: Create database tables**, then **Next: Create an Admin User**.
2. Enter your site name, your name, email, username and a password. Choose whether asset tags count up by themselves (with a prefix such as `IT-`), pick your language and currency, and choose **Next: Save User and Finish**. You land on the dashboard, signed in as the super admin.

Nobody can sign up on their own: you add people under **People**, and they sign in with the username and password you give them. Snipe-IT keeps its own accounts, with optional two-factor authentication, LDAP and SAML under **Admin Settings**, so there's no Ployz login in front of it.

## Your first asset

1. Open **Admin Settings** (the gear at the top right) → **Categories** → **Create New**, name it, for example `Laptops`, and pick **Asset** as the type.
2. Choose **Create New** → **Asset** at the top. Next to **Model**, choose **+** and create a model such as `MacBook Air 13` in your category. Pick **Ready to Deploy** as the status and save.
3. Open the asset, choose **Checkout** (the first button at the top right), pick a user (yourself, at first) and choose **Checkout**. The asset now shows who has it, and its **History** tab records the checkout.

## Good to know

- Snipe-IT sends no email with this template: `MAIL_MAILER` is `array`, which drops every message, so **Forgot your password?** sends nothing and no reset link lands in the logs. To send mail, set `MAIL_MAILER` to `smtp` on the snipe-it service and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable) and `MAIL_FROM_ADDR`, then deploy. Check-out acceptance emails, expiry alerts and low-inventory alerts need it too.
- Snipe-IT's own backups (**Admin Settings** → **Backups**) go to the volume, next to the files they back up. Ployz backs up the volume and the database's volume to your own S3 bucket when you add one under **Organization** → **Backups**.
- To use your own domain, add it to the snipe-it service. `APP_URL` follows the first domain on the service on the next deploy.

## Links

- [Snipe-IT documentation](https://snipe-it.readme.io/docs)
- [Docker install](https://snipe-it.readme.io/docs/docker)
- [API reference](https://snipe-it.readme.io/reference)
- [Snipe-IT on GitHub](https://github.com/grokability/snipe-it)
