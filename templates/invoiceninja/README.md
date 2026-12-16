# Invoice Ninja

Invoice Ninja is a source-available invoicing and billing app, a self-hosted alternative to QuickBooks and FreshBooks. Send invoices, quotes and credit notes as PDFs, take online payments through Stripe, PayPal and other gateways, bill recurring invoices, and track expenses, time and projects, with a client portal where your clients see and pay what they owe. This template runs Invoice Ninja v5 on MySQL and Redis, with logos and documents in S3 storage.

## What gets deployed

- **invoiceninja** (`nginx:1.30-alpine`) on port `8080`, public. It serves Invoice Ninja's web app and passes PHP requests to the app service, the way Invoice Ninja's own Docker setup does. Its check reads Invoice Ninja's `/health` through the app. It serves logos and documents from the S3 store under `/storage/`.
- **app** (`invoiceninja/invoiceninja-debian:5.14`), Invoice Ninja's official image: PHP-FPM, two queue workers, the scheduler, and Chrome for PDFs. On every start it runs the database migrations; on the first, it creates your owner account. Its check calls Invoice Ninja's own health endpoint over FastCGI.
- **mysql** (MySQL) for clients, invoices, payments and settings.
- **redis** (Redis) for the queue, cache and sessions.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with an `invoiceninja` bucket for logos and documents.

The `public` volume (1 GB) holds the web app's static files, which the app copies there on each start for the invoiceninja service to serve. The template generates `APP_KEY`, which encrypts saved gateway keys and passwords; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick Invoice Ninja from the templates, and under **Customize** enter:

- **Owner email**: the email you sign in with.
- **Owner password**: at least 8 characters.

Then **Stage template** and **Deploy**. The first start sets up the database and takes a minute or two.

## First sign-in

Open your Invoice Ninja address from the invoiceninja service in the Ployz dashboard and sign in with the owner email and password you chose. Invoice Ninja asks for your company name and currency, then opens the dashboard. The install values are used once, so change your email or password later in Invoice Ninja, under **Settings** → **User Details**.

Invoice Ninja keeps its own accounts, so there's no Ployz login in front of it. Add your team under **Settings** → **User Management**.

From there:

- Add your address and logo under **Settings** → **Company Details**, on the **Address** and **Logo** tabs.
- Add a client under **Clients** → **New Client**.
- Create an invoice under **Invoices** → **New Invoice**, then open the arrow next to **Save** and choose **View PDF** or **Download**.

## Email

The template doesn't set up email. `MAIL_MAILER` is `array`, which drops every message, so Invoice Ninja doesn't email invoices or password resets. To send mail, set `MAIL_MAILER` to `smtp` on the app service with `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (Sealed), `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME`, and deploy.

## Links

- [Invoice Ninja self-host docs](https://invoiceninja.github.io/docs/self-host/)
- [Invoice Ninja on GitHub](https://github.com/invoiceninja/invoiceninja)
- [Invoice Ninja Docker image](https://github.com/invoiceninja/dockerfiles)
