# Joplin Server

Joplin Server is the sync server for the Joplin note-taking apps on desktop, phone and terminal. It keeps notes, notebooks and attachments in sync between devices, lets users of the same server share notebooks, and publishes notes as web pages. This template self-hosts Joplin Server on PostgreSQL.

## What gets deployed

- **joplin-server** (`joplin/server:3.7.6`) on port `22300`, public. It keeps nothing on disk. Its health check asks Joplin's `/api/ping` with Node inside the container, sending the public host, since Joplin answers only on the address in `APP_BASE_URL`.
- **postgres** (PostgreSQL) holding notes, attachments, accounts and settings.

Joplin publishes only full release tags such as `3.7.6` for its stable server, so the template pins one and a new release comes with a template update. Multi-factor sign-in is on, with a generated `MFA_ENCRYPTION_KEY`.

## Install input

- **Admin password**: at least 12 characters, without spaces. Joplin Server creates its admin, `admin@localhost`, with it on the first start. Later changes go under **Your profile** in Joplin Server; the variable isn't read again.

## First run

1. Open your address from the joplin-server service in the Ployz dashboard and sign in as `admin@localhost` with your admin password. Joplin Server keeps its own accounts, so there's no Ployz login in front of it.
2. Under **Users** → **Add user** on the admin dashboard, create an account for each person who syncs. There's no sign-up page.
3. In each Joplin app, open the sync settings, pick **Joplin Server** and enter the address, the account's email and its password.

Joplin Server reminds the admin that the default admin password hasn't been changed while the admin still uses the install password; changing it under **Your profile** (your name at the top right) clears the reminder.

## Email

Without a mail server, Joplin Server sends nothing and keeps each email it would send, password reset and account confirmation links included, under **Admin** → **Emails** for the admin to open and pass on. They don't go to the log. To send them, add `MAILER_ENABLED=true` and the `MAILER_*` variables from [Joplin's env reference](https://github.com/laurent22/joplin/blob/dev/packages/server/src/env.ts) to the joplin-server service.

## License

Joplin Server is under the Joplin Server Personal Use License: free for personal, non-commercial use. A business needs a Joplin Server Business licence; see [Joplin's plans](https://joplinapp.org/plans/?hosting=self). The Joplin apps are AGPL-3.0.

## Links

- [Joplin Server Docker docs](https://joplinapp.org/help/install/server_docker)
- [Joplin on GitHub](https://github.com/laurent22/joplin)
- [Joplin downloads](https://joplinapp.org/download/)
