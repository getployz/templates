# Metabase

Metabase is open-source business intelligence: ask questions of your data with a point-and-click builder or SQL, turn them into charts and dashboards, and share them. This template runs the open-source edition with PostgreSQL.

## What gets deployed

- **metabase** (`metabase/metabase:v0.65.x`) exposed on port `3000`, with its own sign-in.
- **metabase-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for Metabase's own data, wired over private networking.
- **metabase-postgres-data** persistent volume.

## Install

In the Ployz dashboard, choose **Create**, pick Metabase from the templates, then **Stage template** and **Deploy**. Metabase takes a minute or two to start the first time while it sets up its database.

## First sign-in

Open your Metabase address from the service in the Ployz dashboard as soon as the deploy finishes. Metabase shows its welcome form, where you create your admin account; whoever fills it in first becomes the admin, so do it before you share the address. You can skip adding a database: Metabase comes with a Sample Database to explore.

Metabase keeps its own accounts instead of the Ployz login. Its free edition can't take your Ployz identity from a header (JWT and SAML sign-in are paid features), and public links and embeds must open for people without a login.

## Install via CLI

```bash
ployz template install metabase
ployz deploy
```
