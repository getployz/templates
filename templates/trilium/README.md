# Trilium Notes

Trilium Notes is an open-source, hierarchical note-taking app for building a personal knowledge base: rich text, code, canvases, mind maps and diagrams in a tree of notes, with attributes, full-text search, a journal and protected notes. This template self-hosts the TriliumNext server, which you use from any browser and which the Trilium desktop app syncs with.

## What gets deployed

- **trilium** (`triliumnext/trilium:v0.108.1`) on port `8080`, public, checked at Trilium's own `/api/health-check`.
- **trilium-data**, a 5 GB volume at `/home/node/trilium-data` with the SQLite database `document.db`, attachments inside it, the session secret and Trilium's own daily, weekly and monthly backups.

TriliumNext publishes only full release tags such as `v0.108.1`, so the template pins one and a new Trilium release comes with a template update. Trilium trusts `X-Forwarded-For` only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends, so its log shows each visitor's own address and its limit of 10 failed sign-ins per 15 minutes counts each visitor apart, instead of locking everyone out at once. A cluster enrolled on another private network needs its range added to `TRILIUM_NETWORK_TRUSTEDREVERSEPROXY` on the trilium service.

## First run

Open your Trilium address from the trilium service in the Ployz dashboard right after the deploy. Trilium opens on its setup:

1. Pick a language and choose **Continue**.
2. Choose **New knowledge base**, then **With demo content** or **Empty**.
3. Under **Set password**, choose your password, then log in with it.

Until you set the password, anyone who opens the address can do the setup, so do it as soon as the deploy finishes. Trilium is a single-user app with one password and keeps its own sign-in, so there's no Ployz login in front of it. Trilium has no password reset, so keep the password somewhere safe; while signed in, change it under **Options** → **Password & Auth**.

## Desktop app and API

- **Desktop sync:** install the Trilium desktop app and choose **Connect to an existing server** on its first screen, with your address and password. Use the same Trilium version as the server.
- **ETAPI:** create a token under **Options** → **ETAPI** and send it as the `Authorization` header to `/etapi/…` on your address.

## Links

- [Trilium documentation](https://docs.triliumnotes.org)
- [TriliumNext on GitHub](https://github.com/TriliumNext/Trilium)
- [Desktop app releases](https://github.com/TriliumNext/Trilium/releases)
