# Ghostfolio

Ghostfolio is an open-source wealth management app: it tracks stocks, ETFs, bonds, crypto, precious metals and cash across all your accounts, and shows your net worth, performance, allocations, dividends and fees. This template self-hosts Ghostfolio on PostgreSQL and Redis.

## What gets deployed

- **ghostfolio** (`ghostfolio/ghostfolio:3`, Ghostfolio's official image on its 3.x line) on port `3333`, public. Every start applies database migrations before the app listens. Ployz checks Ghostfolio's own `/api/v1/health`, which answers only once PostgreSQL and Redis both do. It keeps no volume.
- **postgres** (PostgreSQL) for users, accounts, activities, settings and gathered market data.
- **redis** (Redis) for Ghostfolio's cache and its job queue, which gathers market prices in the background.

The template generates `ACCESS_TOKEN_SALT`, which every security token is hashed with, and `JWT_SECRET_KEY`, which signs sessions. Keep both: a new `ACCESS_TOKEN_SALT` makes every saved token stop working.

## Install

In the Ployz dashboard, choose **Create**, pick Ghostfolio from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Ghostfolio address from the ghostfolio service in the Ployz dashboard and choose **Get Started**, then **Create Account**. Ghostfolio has no passwords: it shows a **security token**, which you sign in with, so save it in a password manager. The first user becomes the admin. Then switch off **User Signup** on **Admin Control**'s **Overview** tab, since until then anyone with the address can make their own (empty) account.

Ghostfolio keeps its own users, and its API signs in with Ghostfolio's own tokens, so there's no Ployz login in front of it.

## Market data

Prices come from Yahoo Finance and CoinGecko, which need no key. Ghostfolio gathers recent prices every hour and stores them in PostgreSQL. To raise CoinGecko's limits, set `API_KEY_COINGECKO_DEMO` on the ghostfolio service. To add another provider, set its key (such as `API_KEY_FINANCIAL_MODELING_PREP` or `API_KEY_EOD_HISTORICAL_DATA`) and list it in `DATA_SOURCES` together with the defaults, such as `["COINGECKO","FINANCIAL_MODELING_PREP","MANUAL","YAHOO"]`, then deploy.

## Links

- [Ghostfolio self-hosting](https://github.com/ghostfolio/ghostfolio#self-hosting)
- [Ghostfolio on GitHub](https://github.com/ghostfolio/ghostfolio)
- [Ghostfolio FAQ](https://ghostfol.io/en/faq)
