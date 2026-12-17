# Docmost

Docmost is an open-source wiki and documentation app, a self-hosted alternative to Confluence and Notion. Pages live in spaces, nest inside each other and are edited by several people at once, with comments, history, diagrams, search and public sharing. This template runs Docmost on PostgreSQL, Redis and S3 storage.

## What gets deployed

- **docmost** (`docmost/docmost:0.98`) on port `3000`, public, with Docmost's own `/api/health` check, which passes once PostgreSQL and Redis answer. It serves the app, the API and real-time editing, runs Docmost's background jobs, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for workspaces, users, spaces, pages and their history.
- **redis** (`redis:8.2`) for real-time editing and Docmost's job queue.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with a `docmost` bucket for images, attachments and imports. Docmost serves files itself after checking permissions, so the store needs no public address.

The docmost service keeps no volume, so it can move between servers. The template generates `APP_SECRET`, which signs sign-in sessions; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick Docmost from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Docmost address from the docmost service in the Ployz dashboard. A new Docmost opens on **Create workspace**: enter a workspace name, your name, your email and a password of at least 8 characters, and choose **Create workspace**. Docmost creates the workspace with you as its owner and signs you in. Do this right after the deploy, because whoever finishes the form first becomes the owner.

Docmost keeps its own accounts, so there's no Ployz login in front of it.

## Email and your team

The template doesn't set up email. Docmost then drops invitations, password resets and notifications without sending or logging them. To invite people without email, invite them under **Settings** → **Members**, then copy each invitation's link from the **Pending** tab (**…** → **Copy link**) and send it yourself. Docmost still says **Invitation sent**.

To send mail, add `MAIL_DRIVER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME` to the docmost service (plus `SMTP_SECURE=true` for a server on port 465) and deploy.

## License

Docmost's core is open source under the AGPL 3.0 license. Enterprise Edition features such as SAML and OpenID Connect sign-in, LDAP and audit logs are under Docmost's commercial license and need a license key.

## Links

- [Docmost self-hosting documentation](https://docmost.com/docs/self-hosting/environment-variables)
- [Docmost on GitHub](https://github.com/docmost/docmost)
