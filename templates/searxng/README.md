# SearXNG

SearXNG is a free, open-source metasearch engine you host yourself. It sends each search to Google, Brave, DuckDuckGo, Wikipedia and other engines from your server, merges the results into one page, and never tracks, profiles or shows ads to you. Use it as a private alternative to Google search or a paid engine such as Kagi.

## Variants

Pick one when you add the template:

- **Private (Ployz login)**, the default: only members of your Ployz organization can search its public address, after **Continue with Ployz**. SearXNG has no accounts of its own, so the Ployz login is what keeps the instance yours. It answers HTML and JSON, and other services in the same environment can use it for web search on its private address, which has no login, so run only services you trust beside it. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.
- **Public instance**: anyone can search without signing in. It adds Valkey and turns on SearXNG's limiter, bot detection and link token (`server.public_instance`), which block scripts and floods of searches before search engines ban your server. It answers HTML only.

## What gets deployed

- **searxng** (`searxng/searxng`, a dated build) on port `8080` with your domain and https, checked on `/healthz`. It has no volume.
- **searxng-config**: `settings.yml`, which starts with `use_default_settings: true` and adds Brave to SearXNG's default engines, and `limiter.toml`, which trusts the Ployz proxy's forwarded client address so the limiter sees each visitor.
- **valkey** (Public instance only): Valkey for the limiter's counters, with a generated password.

The template generates `server.secret_key` (`SEARXNG_SECRET`) and sets `base_url` to the service's public domain, so the browser search engine (OpenSearch) follows your domain.

## First search

Open your SearXNG address from the searxng service in the Ployz dashboard (on the Private variant, choose **Continue with Ployz** first) and search. To make it your browser's search engine, right-click Firefox's address bar and choose **Add "SearXNG"**, or in Chrome go to **Settings** → **Search engine** → **Manage search engines** and activate SearXNG.

## Changing settings

Edit `settings.yml` in the searxng-config config in the dashboard and deploy. Write only what you change; SearXNG fills in the rest from its defaults. See [SearXNG's settings docs](https://docs.searxng.org/admin/settings/index.html).

## Links

- [SearXNG documentation](https://docs.searxng.org)
- [Source on GitHub](https://github.com/searxng/searxng)
- [Public instances](https://searx.space)
