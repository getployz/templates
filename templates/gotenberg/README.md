# Gotenberg

Gotenberg is an API that makes PDFs: post HTML, Markdown, a URL or an Office file to it and get a PDF back. Chromium prints web pages, LibreOffice converts Word, Excel, PowerPoint and OpenDocument files, and its PDF routes merge, split, flatten, fill and convert to PDF/A. This template runs it behind basic auth on an https address.

## What gets deployed

- **gotenberg** (`gotenberg/gotenberg:9`) on port `3000`, public, with Gotenberg's `/health` health check. Chromium and LibreOffice start on the first request that needs them. It keeps nothing between requests, so it has no volume.

## Install

The install asks for the **API username** (`gotenberg` by default) and **API password** (at least 16 characters, no colon). Every route but `/health` answers 401 without them. Ployz seals the password, so save it somewhere: to change it, set a new `GOTENBERG_API_BASIC_AUTH_PASSWORD` on the gotenberg service and deploy.

Gotenberg has its own basic auth because apps call it, so there's no Ployz login in front of it. Anyone with the password can make your server open any URL, including addresses on your Servers' private network, so treat it like any other password.

## First PDF

Copy the address from the gotenberg service in the Ployz dashboard, then:

```bash
curl -u <username>:<password> -F url=https://example.com https://<your address>/forms/chromium/convert/url -o example.pdf
curl -u <username>:<password> -F files=@report.docx https://<your address>/forms/libreoffice/convert -o report.pdf
```

Apps in the same project can call `http://<private address>:3000` with the same credentials; in a template that's `http://${{ gotenberg.PLOYZ_PRIVATE_DOMAIN }}:3000`.

## Settings

Every Gotenberg flag can be set as a variable on the gotenberg service, named like the flag in capitals with underscores. For example, `API_TIMEOUT=90s` raises the 30-second request limit. To keep Gotenberg off addresses on your private network, set `CHROMIUM_DENY_PRIVATE_IPS`, `LIBREOFFICE_DENY_PRIVATE_IPS`, `API_DOWNLOAD_FROM_DENY_PRIVATE_IPS` and `WEBHOOK_DENY_PRIVATE_IPS` to `true`; each covers one way Gotenberg fetches a URL.

## Links

- [Gotenberg documentation](https://gotenberg.dev/docs/getting-started/introduction)
- [Configuration](https://gotenberg.dev/docs/configuration)
- [Gotenberg on GitHub](https://github.com/gotenberg/gotenberg)
