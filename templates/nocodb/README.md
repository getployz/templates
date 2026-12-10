# NocoDB

NocoDB is a source-available Airtable alternative: spreadsheet-style tables on a real database, with grid, gallery, kanban, calendar and form views, public share links and a REST API. This template runs it with PostgreSQL.

## What gets deployed

- **nocodb** (`nocodb/nocodb:2026.11.0`) exposed on port `8080`, with its own sign-in.
- **nocodb-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for your projects, wired over private networking.
- **nocodb-data** volume for files attached to rows, and **nocodb-postgres-data** for the database.

## Install

In the Ployz dashboard, choose **Create**, pick NocoDB from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your NocoDB address from the service in the Ployz dashboard as soon as the deploy finishes and sign up. The first account becomes NocoDB's super admin, so create yours before you share the address.

NocoDB keeps its own accounts instead of the Ployz login: its free edition can't take your Ployz identity, shared views and forms (`/nc/view/…`, `/nc/form/…`) must open for people without an account, and scripts and integrations call its REST API with their own API tokens. People who sign up after you see none of your projects until you invite them.

## Install via CLI

```bash
ployz template install nocodb
ployz deploy
```
