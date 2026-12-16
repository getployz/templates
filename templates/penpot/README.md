# Penpot

Penpot is an open-source design and prototyping tool, a Figma alternative that runs in the browser. Teams design boards, components and design tokens together in real time, build clickable prototypes and hand designs to developers with CSS, SVG and HTML in the Inspect tab. This template self-hosts Penpot from its official images, with PostgreSQL, Valkey and S3 storage.

## What gets deployed

- **penpot** (`penpotapp/frontend:2.20`) on port `8080`, public. It serves the app and passes API calls, live updates and exports to the backend and exporter.
- **backend** (`penpotapp/backend:2.20`), private, with Penpot's `/readyz` check. It runs the API and background jobs and upgrades the database each time it starts.
- **exporter** (`penpotapp/exporter:2.20`), private, a headless browser that renders exports for plugins, the API and files on the older renderer.
- **postgres** (PostgreSQL 18) for accounts, teams, projects and files.
- **valkey** (`valkey/valkey`) for live notifications between the backend and the exporter.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with a `penpot` bucket for images, fonts and thumbnails.

None of the Penpot services keeps a volume, so they can move between servers. The backend generates `PENPOT_SECRET_KEY`, which signs sessions and is shared with the exporter; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick Penpot from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Penpot address from the penpot service in the Ployz dashboard, choose **Create an account** and sign up. Penpot signs you in straight away: the template turns off email confirmation, because no mail server is set up.

Penpot keeps its own accounts, so there's no Ployz login in front of it. Sign-up stays open to anyone with the address until you close it: add ` disable-registration` to the end of `PENPOT_FLAGS` on the backend service and deploy. The penpot and exporter services read that variable from the backend. Invitations from **Team management** → **Invitations** still work after that.

## Email

The template doesn't set up email, and Penpot sends none without it: no invitations, no password resets. Create a team (personal projects can't take members), then use **Copy link** on each invitation under **Team management** → **Invitations** and send it yourself. To send mail, add `enable-smtp` to `PENPOT_FLAGS` on the backend service and set Penpot's `PENPOT_SMTP_*` variables there, with the password as a Sealed variable.

## Links

- [Penpot help center](https://help.penpot.app)
- [Penpot self-hosting guide](https://help.penpot.app/technical-guide/getting-started/)
- [Penpot on GitHub](https://github.com/penpot/penpot)
