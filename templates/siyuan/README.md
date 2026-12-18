# SiYuan

SiYuan is a privacy-first personal knowledge base built from blocks: every paragraph, heading and list item can be linked, embedded and queried, with backlinks, Markdown that renders as you type, database tables, flashcards, PDF annotation and an HTTP API. This template self-hosts SiYuan's official Docker server, which you use from any browser.

## What gets deployed

- **siyuan** (`b3log/siyuan:v3.9.0`) on port `6806`, public, checked at SiYuan's `/api/system/version`.
- **siyuan-data**, a 5 GB volume at `/siyuan/workspace` with SiYuan's whole workspace: notebooks as `.sy` files, assets, settings and SiYuan's own data history snapshots.

SiYuan publishes only full release tags such as `v3.9.0`, so the template pins one and a new SiYuan release comes with a template update. The template runs SiYuan on UTC; set `TZ` on the siyuan service to your time zone (such as `Europe/Berlin`) so daily notes follow your day.

## Install input

- **Access authorization code**: at least 12 characters, without spaces. SiYuan's lock screen asks for it before it shows anything. It's stored as the Sealed variable `SIYUAN_ACCESS_AUTH_CODE`, which SiYuan reads at every start. To change the code, delete that variable, add it again with the new code and **Sealed** ticked, and deploy. A lock screen password changed under **Settings** → **Authentication** in SiYuan lasts only until the next restart, when the variable's code comes back.

## First run

Open your SiYuan address from the siyuan service in the Ployz dashboard and type your access authorization code on the lock screen, then choose **Unlock access**. SiYuan is a single-user app with no accounts and keeps its own lock screen, so there's no Ployz login in front of it. **Welcome to SiYuan** opens over your first document, **A Fresh Start**, in **My Notebook**; choose **Simple** or **Full** for the interface, or **Skip and start writing** to keep the default.

## API and clipper

Copy the API token from **Settings** → **Authentication** and send it as `Authorization: Token <token>` to `https://<your address>/api/…`; see the [API docs](https://github.com/siyuan-note/siyuan/blob/master/docs/API.md). The SiYuan web clipper for Chrome and Edge uses the same address and token.

## Apps and sync

SiYuan's desktop and mobile apps keep their own workspaces and sync through SiYuan Cloud, S3 or WebDAV on a paid plan; they don't connect to this server. Use the server from a browser on any device instead. Upstream lists the Docker server's limits: no PDF, HTML or Word export and no Markdown file import.

## Links

- [SiYuan website](https://b3log.org/siyuan/en/)
- [SiYuan on GitHub](https://github.com/siyuan-note/siyuan)
- [Docker hosting notes](https://github.com/siyuan-note/siyuan#docker-hosting)
