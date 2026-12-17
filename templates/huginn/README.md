# Huginn

Huginn builds agents that watch websites, feeds and APIs and act on what they find: alerts, digests, webhooks and more. This template runs Huginn's web app and background worker on PostgreSQL.

## What gets deployed

- **huginn** (`ghcr.io/huginn/huginn-single-process`): the web app on port `3000`, with Huginn's own sign-in. On start it migrates the database and, on the first deploy, creates the admin account from your install inputs along with Huginn's example agents.
- **huginn-worker**: runs scheduled agents, passes events between agents and works through background jobs. It waits for the web app's migrations before it starts.
- **huginn-postgres** with its volume: agents, events, logs and accounts.

## First run

Open the address on the huginn service, choose **Login** and sign in with the admin username and password you chose at install. Open **Agents** to try the examples, such as running **XKCD Source** and reading its events, then create your own with **New Agent**.

Huginn keeps its own accounts instead of the Ployz login. Its sign-up form needs an invitation code, which the template sets to a generated value, so add people yourself under **Account** → **User Management**.

## Email

The template doesn't set up email, so email agents and password-reset emails fail until you add `SMTP_SERVER`, `SMTP_PORT`, `SMTP_DOMAIN`, `SMTP_USER_NAME`, a Sealed `SMTP_PASSWORD` and `EMAIL_FROM_ADDRESS` on both services. An admin can set a new password for anyone under **Account** → **User Management**.

## Links

- [Huginn](https://github.com/huginn/huginn)
- [Docker image](https://github.com/huginn/huginn/tree/master/docker/single-process)
- [Wiki](https://github.com/huginn/huginn/wiki)
