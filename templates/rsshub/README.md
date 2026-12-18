# RSSHub

RSSHub makes RSS feeds for sites that don't offer one: thousands of routes turn YouTube channels, GitHub repositories, Reddit, Telegram channels, Hacker News, news sites and shops into feed addresses your reader polls. This template self-hosts RSSHub with a Redis cache, locked with an access key you choose.

## What gets deployed

- **rsshub** (`diygod/rsshub:chromium-bundled`) on port `1200`, public, with RSSHub's own `/healthz` check. The image includes Chromium for routes that need a browser, which RSSHub starts only while such a route runs. It keeps nothing on disk.
  - `ACCESS_KEY` is your access key: every feed needs `?key=` or a per-feed `?code=`.
  - `CACHE_TYPE` is `redis`, so feeds are cached for 5 minutes in the redis service.
  - `DISALLOW_ROBOT` asks search engines not to index it, and `DEBUG_INFO` is off, so the welcome page doesn't list which feeds you read.
- **redis** (Redis) for the feed cache. Losing it loses nothing: RSSHub fetches the feeds again.

RSSHub publishes only rolling builds, fixing broken routes almost daily. A **Deploy** of the rsshub service pulls the newest one.

## Install inputs

- **Access key**: at least 16 letters, numbers, dashes or underscores. Ployz seals it, so save it in your password manager.

## Who can use it

Feed readers can't sign in, so there's no Ployz login in front of RSSHub. RSSHub's access key protects it instead: without `?key=<your access key>` or a matching `?code=`, every feed answers `403`. The welcome page, `robots.txt` and the logo load for anyone.

To share one feed without the key, use `?code=<md5>`, where `<md5>` is the MD5 of the route path followed by your key, such as the MD5 of `/telegram/channel/awesomeRSSHub` and your key written together.

## First feed

1. Open your RSSHub address from the rsshub service in the Ployz dashboard.
2. Find a route in the [route list](https://docs.rsshub.app/routes/popular), such as `/github/issue/DIYgod/RSSHub/open`.
3. Open `https://<your address>/github/issue/DIYgod/RSSHub/open?key=<your access key>`, check the feed loads, and paste the address into your feed reader.

Routes that need an account, such as X (Twitter) or YouTube, list a cookie or token variable on their page. Add it to the rsshub service in the dashboard and deploy.

## Links

- [RSSHub documentation](https://docs.rsshub.app)
- [Routes](https://docs.rsshub.app/routes/popular)
- [Configuration](https://docs.rsshub.app/deploy/config)
- [RSSHub on GitHub](https://github.com/DIYgod/RSSHub)
