# Crawl4AI

[Crawl4AI](https://crawl4ai.com) is an open-source web crawler built for LLMs. Its server opens each page in a headless Chromium and returns clean markdown, HTML, links, screenshots or PDFs over an HTTP API, with an MCP endpoint for AI agents, a playground and a monitoring dashboard. With a language model connected, it also extracts structured JSON from pages.

## What gets deployed

- **crawl4ai** (`unclecode/crawl4ai:0.9`), public on port `11235`. It runs the API and its headless browsers, and keeps nothing on disk you need.
- **crawl4ai-redis** (`redis:8.2`), private, with a generated password. It holds background job results and the dashboard's statistics, so they survive a redeploy of the crawl4ai service.

## Install

In the Ployz dashboard, choose **Create**, pick Crawl4AI from the templates, and fill in:

- **API token**: at least 24 characters, using letters, numbers, `-` and `_`. Every request sends it as `Authorization: Bearer <token>`, and the playground asks for it. Save it in your password manager, because Ployz seals it and the dashboard can't show it again.
- **LLM provider and model**, **LLM API key** and **LLM base URL** (optional): a model for LLM extraction and the `/llm` endpoint, such as `openai/gpt-4o-mini`. Leave them empty to crawl only.

Crawl4AI checks the token itself, because apps and scripts call it, so there's no Ployz login in front of it. Only `GET /health` and the playground and dashboard pages load without the token; the pages need it to do anything.

## First run

1. Open the address shown on the crawl4ai service. It lands on the playground.
2. Paste your API token into the **API token** box at the top right and click **Set**.
3. In **Request Builder**, pick `/md` from the menu at the top right, enter `https://example.com` and click **Run**. The page comes back as markdown.
4. Call the API from your code:

   ```bash
   curl -X POST "https://<your address>/md" \
     -H "Authorization: Bearer <your token>" \
     -H "Content-Type: application/json" \
     -d '{"url": "https://example.com"}'
   ```

The monitoring dashboard is at `https://<your address>/dashboard`; set the token there too.

## Settings

Change these on the crawl4ai service in the dashboard, then deploy:

- `CRAWL4AI_ALLOW_DEEP_CRAWL=true` allows deep crawls that follow links, up to 100 pages and 5 links deep each. They're off by default.
- `CRAWL4AI_ALLOW_INTERNAL_URLS=true` lets it crawl private addresses, such as other apps on your servers. It's off by default, so the token can't be used to reach them.
- `CRAWL4AI_UPSTREAM_PROXY` sends its traffic through your own HTTP proxy.
- `LLM_PROVIDER`, `LLM_API_KEY` and `LLM_BASE_URL` set the model. For the Ollama template on your servers, use `ollama/<model>` and `${{ ollama.OLLAMA_BASE_URL }}`.

## Credits

This product includes software developed by UncleCode (https://x.com/unclecode) as part of the Crawl4AI project (https://github.com/unclecode/crawl4ai). Crawl4AI is licensed under the Apache License 2.0 with an added attribution requirement; see its [LICENSE](https://github.com/unclecode/crawl4ai/blob/main/LICENSE).

## Links

- [Self-hosting guide](https://docs.crawl4ai.com/core/self-hosting/)
- [Docker server README](https://github.com/unclecode/crawl4ai/blob/main/deploy/docker/README.md)
- [Source on GitHub](https://github.com/unclecode/crawl4ai)
