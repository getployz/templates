# Plane

Plane is an open-source project management app, a self-hosted alternative to Jira and Linear. Teams track work items in projects, plan sprints with cycles, group features into modules, and keep specs and notes in pages edited together in real time. This template runs Plane's Community Edition on PostgreSQL, Redis and S3 storage.

## What gets deployed

- **plane** (`makeplane/plane-proxy`) on port `80`, public. Plane's own proxy image, with a Caddyfile from the template that sends each path to its service on the private network: `/god-mode/` to admin, `/spaces/` to space, `/live/` to live, `/api/`, `/auth/` and `/static/` to api, `/uploads/` to the S3 store, and everything else to web. Its health check is the API's `/api/instances/` through the proxy.
- **web** (`makeplane/plane-frontend`), the main web app, checked at `/`.
- **space** (`makeplane/plane-space`), the public pages of projects you publish, checked at `/spaces/`.
- **admin** (`makeplane/plane-admin`), the instance admin ("god mode"), checked at `/god-mode/`.
- **live** (`makeplane/plane-live`), the real-time editing server for pages, checked at `/live/health`.
- **api** (`makeplane/plane-backend`), the Django API, checked with a request to its root. Before each deploy it runs Plane's migrator, so the database is upgraded before the new API starts.
- **worker** and **beat** (`makeplane/plane-backend`), Plane's Celery worker and scheduler. The worker answers a Celery ping as its health check; the scheduler's check is that its process runs.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for workspaces, projects, work items, pages and users.
- **redis** (`redis:8.2`) for Plane's cache, and on a separate Redis database, its job queue. Plane's own Docker setup runs RabbitMQ for the queue; Celery takes Redis just as well, so this template doesn't.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with an `uploads` bucket for images and attachments. Browsers upload and download through the plane service's `/uploads/` path, so it needs no public address.

None of Plane's own services keeps a volume, so they can move between servers. The template generates `SECRET_KEY` and `LIVE_SERVER_SECRET_KEY` on the api service; the others read them from there.

## Install

In the Ployz dashboard, choose **Create**, pick Plane from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first deploy runs every database migration and takes about five minutes.

## First run

1. Open your Plane address from the plane service in the Ployz dashboard. Plane opens on **Welcome to Plane**: choose **Get started** and fill in the instance admin form. Do this right after the deploy, because whoever finishes it first becomes the instance admin. Untick the usage-data box if you don't want Plane to collect anonymous usage data.
2. Choose **Redirect to Plane**, sign in with the same email and password, set up your profile and create your first workspace.
3. Add a project, then your first work item.

Plane keeps its own accounts, so there's no Ployz login in front of it. Plane lets anyone sign up by default; turn that off under **Authentication** in the instance admin at `/god-mode/` to allow only people you invite.

## Email

The template doesn't set up email. Without it, Plane sends no invites, sign-in codes or password-reset links, and doesn't log them. Add your SMTP server under **Email** in the instance admin; Plane saves it in the database, so it stays across deploys.

## Links

- [Plane self-hosting documentation](https://developers.plane.so/self-hosting/overview)
- [Plane on GitHub](https://github.com/makeplane/plane)
