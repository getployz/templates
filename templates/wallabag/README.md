# wallabag

wallabag is a read-it-later app. It saves web articles as clean, readable copies, without the ads and menus around them, so you can read them later in the browser, in its Android and iOS apps, or on an e-reader. This template self-hosts wallabag on PostgreSQL.

## What gets deployed

- **wallabag** (`wallabag/wallabag:2.6`) on port `80`, public. Its health check is wallabag's `/api/info`. A pre-deploy step creates wallabag's tables and the admin account on the first deploy, and runs wallabag's database migrations on every deploy. Images that wallabag downloads, when you turn that on, go to the `wallabag-images` volume.
- **postgres** (PostgreSQL) for articles, tags, annotations, users and settings.

## Install inputs

- **Admin password** (Sealed): the password of the `wallabag` admin account, set on the first deploy. Change it in wallabag afterwards; editing the variable later does nothing.

## First sign-in

Open your wallabag address from the wallabag service in the Ployz dashboard and sign in as `wallabag` with the admin password you chose. wallabag keeps its own accounts, so there's no Ployz login in front of it. Public sign-up is off; the admin adds people under **Users management**.

## Email

The template doesn't set up email, so **Forgot your password?** ends on a 500 error page and wallabag sends no mail; it doesn't write reset links to its logs. Use an authenticator app, not email, for two-factor sign-in. To send mail, set `SYMFONY__ENV__MAILER_DSN` (an SMTP URL, Sealed) and `SYMFONY__ENV__FROM_EMAIL` on the wallabag service and deploy.

## Links

- [wallabag documentation](https://doc.wallabag.org)
- [wallabag on GitHub](https://github.com/wallabag/wallabag)
- [wallabag Docker image](https://github.com/wallabag/docker)
