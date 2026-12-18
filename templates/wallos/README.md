# Wallos

[Wallos](https://wallosapp.com) is an open-source subscription tracker: list everything you pay for again and again, see what it costs each month and year, and get a reminder before each payment. This template self-hosts it as a single service.

## What gets deployed

- **wallos** (`bellamy/wallos`) on port `80`, public, with Wallos's `/health.php` check. The image runs nginx, PHP and the cron jobs that move payment dates forward, fetch exchange rates and send reminders. It creates its SQLite database on the first start and migrates it on every start.
- **wallos-db**, a 1 GB volume at `/var/www/html/db` with the SQLite database: accounts, subscriptions and every setting changed in Wallos, including SMTP and notifications.
- **wallos-logos**, a 1 GB volume at `/var/www/html/images/uploads/logos` with the logos and avatars you upload.

`TZ` is set to `UTC`. Wallos's daily jobs run at set hours in that zone, so change `TZ` on the wallos service to your own zone, such as `Europe/Berlin`, and deploy.

The image is pinned to a full release, because Wallos publishes no major or minor tags.

## First sign-in

Open your Wallos address from the wallos service in the Ployz dashboard. Wallos opens on its registration form: the first account becomes the admin, so register right after the deploy. Registration then closes; the admin adds more accounts under **Admin** → **Create User**, or turns registrations back on under **Admin** → **Registrations**. Wallos keeps its own accounts, so there's no Ployz login in front of it.

The first start writes a setup token to the logs. It only lets someone restore a backup from the registration form, which is gone once the first account exists.

## Email

Wallos sends no email until you fill in **Admin** → **SMTP Settings**, and shows **Forgot password** only once **Server URL** under **Admin** → **Registrations** is set too. Until then the sign-in page has no **Forgot password** link, and Wallos has no admin password reset: the admin can only delete an account under **Admin** → **User Management** and create it again. Reminders go only through the other channels under **Settings** → **Notifications**.

## Links

- [Wallos on GitHub](https://github.com/ellite/Wallos)
- [Wallos website](https://wallosapp.com)
- [Docker image](https://hub.docker.com/r/bellamy/wallos)
