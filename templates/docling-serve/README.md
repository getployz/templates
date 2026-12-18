# Docling Serve

Docling Serve is the HTTP API of [Docling](https://github.com/docling-project/docling), the open source document converter: send it a PDF, Word, PowerPoint, Excel, HTML or image file, or a URL, and get back Markdown, HTML, text, DoclingDocument JSON or chunks ready for embedding. Its own models read the layout, reading order and tables, and OCR handles scanned pages. This template runs it with its web UI, behind an API key.

## What gets deployed

- **docling-serve** (`ghcr.io/docling-project/docling-serve-cpu:v1.43.0`) on port `5001`, public. The CPU image ships with Docling's models, so it needs no GPU and downloads nothing at start. Its health check is `/ready`, which passes once the models are loaded. A result is removed 5 minutes after it's fetched, so it has no volume.

## Install

The install asks for an **API key** of at least 16 characters. Every conversion request needs it in the `X-Api-Key` header, and the web UI asks for it. `/health`, `/ready`, `/version`, `/v1/capabilities`, Prometheus metrics at `/metrics`, the UI page and the API reference (`/docs`, `/openapi.json`) answer without it. Ployz seals the key, so save it somewhere: to change it, set a new `DOCLING_SERVE_API_KEY` on the docling-serve service and deploy.

Docling Serve has its own key because apps call it, so there's no Ployz login in front of it. Anyone with the key can make your server fetch any URL, including addresses on your Servers' private network.

## First conversion

Open the address shown on the docling-serve service in the Ployz dashboard for the web UI, or call the API:

```bash
curl -H "X-Api-Key: <your key>" -F files=@report.pdf https://<your address>/v1/convert/file
```

Apps in the same project call `http://<private address>:5001` with the same key; in a variable that's `http://${{ docling-serve.PLOYZ_PRIVATE_DOMAIN }}:5001`.

## Settings

Every option is a `DOCLING_SERVE_` variable on the docling-serve service. Useful ones:

- `DOCLING_SERVE_MAX_SYNC_WAIT` (120 seconds by default): how long the synchronous convert routes wait before giving up. Use the `/async` routes for long documents.
- `DOCLING_SERVE_MAX_NUM_PAGES` and `DOCLING_SERVE_MAX_FILE_SIZE`: limits per document.
- `DOCLING_SERVE_ENG_LOC_NUM_WORKERS` (2): conversions run at the same time.
- `DOCLING_SERVE_ENABLE_REMOTE_SERVICES`: lets pipelines call model APIs, such as a hosted vision model.

## Links

- [Docling documentation](https://docling-project.github.io/docling/)
- [Docling Serve configuration](https://github.com/docling-project/docling-serve/blob/main/docs/configuration.md)
- [Docling Serve on GitHub](https://github.com/docling-project/docling-serve)
