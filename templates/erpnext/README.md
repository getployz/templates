# ERPNext

ERPNext is an open-source ERP on the Frappe framework: accounting, invoicing, sales and purchase orders, stock, manufacturing, projects, CRM and a helpdesk in one app, with a REST API on every record. This template runs ERPNext 16 the way Frappe's own Docker setup does, on MariaDB and Redis, as a self-hosted alternative to Frappe Cloud.

## What gets deployed

- **erpnext** (`frappe/erpnext:v16`, nginx) on port `8080`, public. It serves the static assets and uploaded public files, and passes everything else to the backend and the realtime service. Its health check is Frappe's `/api/method/ping` through nginx.
- **backend** (`frappe/erpnext:v16`, Gunicorn) on port `8000`, private. Its pre-deploy step writes the bench settings, creates the site with ERPNext on the first deploy, and runs `bench migrate` on every later one. The first deploy also sets PDFs to Frappe's PlutoPrint renderer, because the image's default Chromium renderer can't start in it.
- **websocket** (`frappe/erpnext:v16`, Node.js Socket.IO) on port `9000`, private, for live updates in the browser.
- **worker** (`frappe/erpnext:v16`) runs background jobs from the `short`, `default` and `long` queues. Raise its replicas for heavy imports or reports.
- **scheduler** (`frappe/erpnext:v16`) queues ERPNext's scheduled jobs, such as recurring invoices and reminders.
- **mariadb** (`mariadb:11.8`) with utf8mb4 and snapshot isolation off, as ERPNext 16 needs.
- **redis-cache** and **redis-queue** (`redis:8.2`), each with a generated password.

The ERPNext services share the `sites` volume, which holds the site's configuration and encryption key and every uploaded file.

## Install

In the Ployz dashboard, choose **Create**, pick ERPNext from the templates, enter an **Admin password**, then **Stage template** and **Deploy**. The first deploy creates the database and installs ERPNext, which takes a few minutes. The password is used once, to create the Administrator account, so changing the install field later does nothing.

## First sign-in

Open your ERPNext address from the erpnext service in the Ployz dashboard and sign in as `Administrator` with the admin password. ERPNext opens its setup wizard: pick your country, create your own account (your sign-in from then on), enter your company and choose **Complete Setup**. Then add a customer and a sales invoice.

ERPNext keeps its own users and roles, so there's no Ployz login in front of it. Your website, web forms, customer portal and REST API stay reachable.

## Server size

4 GB of memory is enough for a small team: the services use about 600 MB at rest, and the first deploy peaks at about 2 GB for the whole Server. Give it 8 GB for many people at once, big imports or more worker replicas.

## Email

The template doesn't set up email. Until you add an **Email Account** with outgoing mail enabled, ERPNext keeps emails, including password-reset links, in its **Email Queue** and doesn't write them to the logs.

## Backups

Back up the mariadb service and the `sites` volume together. The site's `site_config.json` on that volume holds the encryption key for stored passwords, and uploaded files live there too.

## Links

- [ERPNext documentation](https://docs.frappe.io/erpnext/user/manual/en/introduction)
- [ERPNext on GitHub](https://github.com/frappe/erpnext)
- [frappe_docker](https://github.com/frappe/frappe_docker)
