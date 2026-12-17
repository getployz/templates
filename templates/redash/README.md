# Redash

Redash lets people who know SQL query their databases, chart the results and share them on dashboards that refresh on a schedule. This template runs it the way Redash's own setup script does, on PostgreSQL and Redis.

## What gets deployed

- **redash** (`redash/redash:26.9.0`): the web app and API on port `5000`, with Redash's own sign-in. Its pre-deploy step creates the tables on a new database and runs migrations on later deploys.
- **redash-scheduler**: queues scheduled query refreshes, alerts and housekeeping.
- **redash-worker**: runs queries, schema refreshes, emails and housekeeping from the Redis queue. Raise its replicas to run more queries at once.
- **redash-postgres** with its volume: Redash's queries, dashboards, users, data sources and cached results.
- **redash-redis** with its volume: the job queue.

## First run

Open the address on the redash service as soon as the deploy finishes and fill in Redash's setup form: your name, email, password and organization name. Whoever fills it in first becomes the admin, so do it before you share the address. Then connect a data source and write your first query.

Redash keeps its own accounts instead of the Ployz login, so public dashboard links and embeds open for people without one.

## Email

The template sets up no email server. Without one, Redash shows invite links on screen for you to pass on, an admin gets a password-reset link from a person's page under **Settings** → **Users**, and **Forgot password** sends nothing. To send email, set the `REDASH_MAIL_*` variables on the redash, redash-scheduler and redash-worker services (see the FAQ on the template page).

## Links

- [Redash](https://redash.io)
- [Help center](https://redash.io/help/)
- [Source](https://github.com/getredash/redash)
