# NocoBase

NocoBase is a plugin-based no-code platform for business systems such as CRMs, ticketing and inventory apps. You model data as collections with typed fields and relations, build pages from table, form, kanban, calendar and chart blocks, control access with roles, and automate steps with workflows.

## What gets deployed

- **nocobase** (`nocobase/nocobase:2.2`) on port `80`, public, with NocoBase's own `/api/__health_check`. Its `nocobase-storage` volume holds uploads, plugins you add and logs. On its first start it creates its tables and the admin account; on later starts it migrates the database.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for collections, rows, pages, users and settings, with `wal_level=logical` as NocoBase's own Docker setup runs it.

The template generates `APP_KEY`, which signs sign-in tokens, and the database password.

## Install

In the Ployz dashboard, choose **Create**, pick NocoBase from the templates, and fill in:

- **Admin email**: the email you sign in with.
- **Admin password**: at least 8 characters.

Then **Stage template** and **Deploy**. NocoBase reads both only on its first start, so change the password later from your avatar in NocoBase, not in the dashboard.

## First sign-in

Open your NocoBase address from the nocobase service in the Ployz dashboard and sign in with the admin email and password. Create a collection from the gear icon → **Data sources**, then turn on **UI Editor**, add a page from **Add menu item** → **Modern page (v2)**, and add a **Table** block for your collection.

NocoBase keeps its own accounts, roles and API keys, so there's no Ployz login in front of it.

## License

NocoBase's Community edition is free under the NocoBase License, Apache 2.0 with added terms: keep NocoBase's name and links in the interface, and don't offer it as a public no-code, low-code or AI platform service. Some plugins need a paid commercial license.

## Links

- [NocoBase Docker docs](https://docs.nocobase.com/get-started/installation/docker)
- [Environment variables](https://docs.nocobase.com/get-started/installation/env)
- [NocoBase on GitHub](https://github.com/nocobase/nocobase)
