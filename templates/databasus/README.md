# Databasus

Databasus (formerly Postgresus) is an open-source web app for scheduled database backups. It backs up PostgreSQL, MySQL, MariaDB and MongoDB to S3 and S3-compatible stores, Azure Blob Storage, FTP, SFTP or the server itself, encrypts every backup, alerts you when one fails, and restores a backup from the same page. This template runs it from its official Docker image.

## What gets deployed

- **databasus** (`databasus/databasus:v3.81.0`), public on port `4005`, with Databasus's own `/api/v1/system/health` check. Its accounts, settings and encryption key live in an embedded PostgreSQL on the volume.
- **databasus-data** persistent volume (10 GB) mounted at `/databasus-data`, which also holds backups you keep in **Local storage**.

Databasus keeps its own accounts, so it has no Ployz login. Anonymous telemetry is off.

## First run

1. Open the databasus service's address in the Ployz dashboard and sign up. The first account becomes the owner.
2. Save the master key Databasus shows. It decrypts your backups and Databasus's own backup if the server is lost.
3. Create a workspace, then add a database, a storage and a schedule, and choose **Make backup right now**.

## Backing up a PostgreSQL service in your project

Ployz seals a database's generated password, so the dashboard never shows it and you can't type it into Databasus. Hand the database over by reference instead: on the databasus service, add a variable named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}`, and deploy.

Each time it starts, the databasus service connects with that URL and creates or updates a `databasus` user on the database, with the backup password you chose at install. That user is a member of the URL's user and may create users, which lets Databasus make its own read-only backup user and restore backups. The service's logs show the host, port and database name for each URL; search them for `can back up`. In Databasus, choose **Add database** → **PostgreSQL**, enter them with the username `databasus` and your backup password, and accept **Yes, create read-only user**. The URLs and the backup password are removed from the environment before Databasus starts.

For MySQL, MariaDB and MongoDB, Databasus asks for a user whose password you know; create one with an admin tool such as Adminer or mongo-express.

## Mail

The template doesn't set up email, so Databasus hides **Forgot password** and can't send reset codes, sign-in codes or alerts by email. To turn email on, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM` to the databasus service and deploy.

## Links

- [Databasus documentation](https://databasus.com/installation)
- [Databasus on GitHub](https://github.com/databasus/databasus)
