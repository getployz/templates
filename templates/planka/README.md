# PLANKA

PLANKA is a real-time kanban board for teams, a self-hosted alternative to Trello. Boards live in projects and hold lists of cards with tasks, labels, due dates, members, comments and attachments, and every change shows up live for everyone on the board. This template runs PLANKA on PostgreSQL and S3 storage.

## What gets deployed

- **planka** (`ghcr.io/plankanban/planka:2.3.1`) on port `1337`, public, checked with PLANKA's own health check. It serves the app, the API and live updates, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for projects, boards, cards, comments and users.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `planka` bucket for attachments, avatars and board backgrounds. It has no public address: PLANKA reads each file and serves it to signed-in people itself.

The planka service keeps no volume, so it can move between servers. The template generates `SECRET_KEY`, which signs every sign-in token; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick PLANKA from the templates, fill in **Admin email**, **Admin password** and **Admin name**, then **Stage template** and **Deploy**.

## First sign-in

PLANKA has no sign-up page and no default login. The template creates the admin from the email, password and name you entered, so open the planka service's address once the deploy finishes and sign in with them. PLANKA keeps its own accounts, so there's no Ployz login in front of it.

PLANKA keeps that admin locked to the template's variables: its email, password and name can't be changed or deleted inside PLANKA. To change its password, open the planka service's **Variables**, delete `DEFAULT_ADMIN_PASSWORD` from its menu, add it again with **New Variable** and **Sealed** ticked, and deploy. Add your team under **Administration** → **Users**; PLANKA has no self-service password reset, so the admin sets a new password for anyone who forgets theirs.

## Email

The template doesn't set up email, so PLANKA sends no notifications by email and doesn't log them. Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM` to the planka service and deploy, or fill in the SMTP settings in PLANKA's administration.

## License

PLANKA's Community edition is source-available under the PLANKA Fair Use License: free to self-host for your own team or company, but not to sell as a hosted service.

## Links

- [PLANKA documentation](https://docs.planka.cloud/docs/welcome)
- [PLANKA on GitHub](https://github.com/plankanban/planka)
