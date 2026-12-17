# IT-Tools

IT-Tools is a collection of developer and admin utilities in one web page: JWT, Base64 and URL decoders, UUID, password and hash generators, a crontab reader, JSON, YAML and SQL formatters, IPv4 subnet maths, QR codes and many more. Every tool runs in your browser, so what you paste in never reaches the server. This template self-hosts it so you and your team can use those tools on secrets without handing them to a public website.

## What gets deployed

- **it-tools** (`corentinth/it-tools:2024.10.22-7ca5933`) on port `80`, public, with a health check on the app's own page. It's a small nginx serving the built app, with no database and no volume.

## First visit

Open your IT-Tools address from the it-tools service in the Ployz dashboard. There's no account and no setup: the list of tools opens straight away. Search with the box at the top, and choose the heart on a tool to keep it in your favorites, which are saved in your browser.

## What talks to other servers

Nothing you type. IT-Tools' page-view tracking is off in the image, so it doesn't report visits to plausible.io. The ASCII Art Text tool loads its fonts from unpkg.com, sending only the font name.

## Who can reach it

Anyone with the address can open IT-Tools, and there's no Ployz login in front of it. IT-Tools has no accounts and stores nothing on the server, so a visitor gets the same empty set of tools you started with and never sees what you typed. A login would protect nothing, and it would stop you sharing a tool's address with someone outside your Ployz organization.

## Image tag

IT-Tools publishes only full release tags (such as `2024.10.22-7ca5933`), `latest` and `nightly`, so the template pins the newest release. The app has no server-side data, so moving to a newer release is safe.

## Links

- [IT-Tools](https://it-tools.tech)
- [IT-Tools on GitHub](https://github.com/CorentinTh/it-tools)
