# Odoo

Odoo is an open-source suite of business apps that share one database: CRM, Sales, Invoicing, Inventory, Purchase, Project, Website, eCommerce, Point of Sale, Manufacturing and many more. You install only the apps you need from inside Odoo. This template self-hosts **Odoo Community**, the free LGPL edition, from Odoo's official Docker image on PostgreSQL, as a hosted alternative to Odoo Online that you run on your own server.

## What gets deployed

- **odoo** (`odoo:20`) on port `8069`, public, with Odoo's own `/web/health` check, which also checks the database connection. It runs with proxy mode on, so links and redirects use your HTTPS address, and in Odoo's default threaded mode, which serves the web client, chat and notifications on that one port. Its filestore (attachments, images and assets) is on the `odoo-data` volume at `/var/lib/odoo`.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for every record, setting and user, with the database user `odoo` (Odoo refuses to run as `postgres`) and a generated password.

## Install

In the Ployz dashboard, choose **Create**, pick Odoo from the templates, fill in the **Admin email** and **Admin password**, then **Stage template** and **Deploy**.

The first deploy creates the `odoo` database with only Odoo's base modules and makes your admin account from those two fields. Later deploys see the database and leave it alone, so changing the fields afterwards changes nothing in Odoo. Change your password in Odoo under your avatar → **My Preferences** → **Security** instead.

## First sign-in

Open your Odoo address from the odoo service in the Ployz dashboard and sign in with the admin email and password. Open **Apps**, choose **Activate** on CRM, Sales or whichever app you need, and create your first record. Invite your team under **Settings** → **Users**.

Odoo keeps its own users, so there's no Ployz login in front of it, and your website, shop and customer portal stay public.

## The database manager

Odoo's database manager (`/web/database/manager`, used to create, back up, copy and drop databases from the browser) is switched off, and a generated master password guards it as well. This keeps strangers from creating or dropping databases on a public address. Back up the postgres service and the `odoo-data` volume instead; a database restored without its filestore loses its attachments.

## Email

The template doesn't set up email. In Odoo, open **Settings** → **General Settings**, turn on **Use Custom Email Servers**, add your SMTP server and set the **Alias Domain**. Until then, outgoing emails, invitations and password resets fail to send.

## Custom modules

The template runs the official image with Odoo's built-in apps. To add modules from the Odoo Apps store or the OCA, build your own image on top of `odoo:20` with them in `/mnt/extra-addons`, and point the odoo service at that image.

## Links

- [Odoo on-premise documentation](https://www.odoo.com/documentation/master/administration/on_premise.html)
- [Odoo on GitHub](https://github.com/odoo/odoo)
- [Official Odoo Docker image](https://hub.docker.com/_/odoo)
