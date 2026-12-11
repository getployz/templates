# Firecrawl

[Firecrawl](https://www.firecrawl.dev) is an open-source API that turns websites into LLM-ready data: send it a URL and it returns the page as clean markdown, HTML, links or a screenshot, rendering JavaScript in a headless browser when it has to. It crawls whole sites, maps their URLs and searches the web, and with a language model connected it extracts structured JSON. This template self-hosts it with an API key in front, so you scrape as much as your server handles instead of paying per page on Firecrawl Cloud.

## What gets deployed

The services follow Firecrawl's own self-host setup:

- **firecrawl** (`caddy:2`) on port `8080`, public. It checks every request for `Authorization: Bearer <your API key>` and passes it to the API, and answers anything else with a 401. Its health check is the API's own `/health/liveness`, served at `/health`.
- **firecrawl-api** (`ghcr.io/firecrawl/firecrawl:2.11`) serves the Firecrawl API on port `3002`, private. Each deploy first applies Firecrawl's NuQ queue schema to PostgreSQL; every statement in it is safe to run again.
- **firecrawl-worker** (same image) runs crawls: it finds links and queues each page.
- **firecrawl-nuq-worker** (same image, 3 replicas) scrapes pages from the queue, one at a time each.
- **firecrawl-playwright** (`ghcr.io/firecrawl/playwright-service`) is the headless Chromium the workers send JavaScript-heavy pages to.
- **firecrawl-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) holds the NuQ job queue in the `postgres` database. NuQ schedules its cleanup with `pg_cron`, which this image ships and preloads.
- **firecrawl-redis** (`redis:8.2`) holds crawl state and rate limits.

Only PostgreSQL and Redis keep volumes, so the Firecrawl services can run on any of your servers and the workers can scale out.

### Differences from upstream's Compose file

- **An API key.** Self-hosted Firecrawl has no API keys of its own and its API is open to anyone who reaches it. The firecrawl service adds the key check, with the same header Firecrawl Cloud uses, so the SDKs work with just your address and key.
- **No RabbitMQ.** RabbitMQ only speeds up handing jobs to the scrape workers. Without it they take jobs from PostgreSQL directly, as in Firecrawl's Kubernetes example.
- **No custom Postgres image.** Upstream's `nuq-postgres` image is PostgreSQL 17 with `pg_cron` and the schema baked in, published only as `latest`. The standard PostgreSQL template already ships `pg_cron`, so the template applies the same schema at deploy instead. It leaves out upstream's `ALTER SYSTEM` tuning for large servers, such as a 16 GB WAL.

## Install

In the Ployz dashboard, choose **Create**, pick Firecrawl from the templates, and fill in:

- **API key**: what your apps send as `Authorization: Bearer <key>`. Use at least 16 characters, such as `fc-` and a long random string. The firecrawl service won't start with a shorter one.
- **OpenAI API key**, **OpenAI-compatible base URL** and **Model name** (optional): a model for extract and JSON output. Leave them empty to scrape and crawl only.

Then **Stage template** and **Deploy**.

## First scrape

Copy your Firecrawl address from the firecrawl service in the dashboard. Opening it in a browser shows `Unauthorized`; that's the key check working. Then scrape a page:

```sh
curl https://your-address/v2/scrape \
  -H "Authorization: Bearer $FIRECRAWL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

Crawl a site with `POST /v2/crawl` and follow it with `GET /v2/crawl/<id>`. The [API reference](https://docs.firecrawl.dev/api-reference/introduction) covers every endpoint.

## Use it from your apps

Set the API URL to your Firecrawl address and the API key to yours:

- Python SDK: `Firecrawl(api_key="…", api_url="https://your-address")`
- Node SDK: `new Firecrawl({ apiKey: "…", apiUrl: "https://your-address" })`
- n8n: an HTTP Request node that posts to `https://your-address/v2/scrape` with the header `Authorization: Bearer <key>`. n8n's Firecrawl node checks its credential against Firecrawl Cloud's credit usage endpoint, which the self-hosted API doesn't have.
- Firecrawl MCP server: `FIRECRAWL_API_KEY` and `FIRECRAWL_API_URL`.

Follow a crawl by polling its status (`getCrawlStatus` in the Node SDK). The Node SDK's live crawl watcher sends the key as a WebSocket subprotocol, which the key check doesn't read.

## Settings

- **Change the API key:** set `FIRECRAWL_API_KEY` on the firecrawl service under Variables and deploy.
- **A language model later:** set `OPENAI_API_KEY` (and `OPENAI_BASE_URL`, `MODEL_NAME` for another provider) on the firecrawl-api, firecrawl-worker and firecrawl-nuq-worker services and deploy. To use the Ollama template instead, set `OLLAMA_BASE_URL` to `${{ ollama.OLLAMA_BASE_URL }}` on the same services.
- **A proxy for the browser:** set `PROXY_SERVER`, `PROXY_USERNAME` and `PROXY_PASSWORD` on the firecrawl-playwright service.
- **More throughput:** add replicas to firecrawl-nuq-worker, and raise `MAX_CONCURRENT_PAGES` on firecrawl-playwright if the server has the memory.

Self-hosted Firecrawl doesn't include Fire-engine, Firecrawl Cloud's scraper with proxy rotation and anti-bot handling, so sites that block bots may refuse it.

## Links

- [Firecrawl self-hosting guide](https://docs.firecrawl.dev/contributing/self-host)
- [Firecrawl API reference](https://docs.firecrawl.dev/api-reference/introduction)
- [Firecrawl on GitHub](https://github.com/firecrawl/firecrawl)
