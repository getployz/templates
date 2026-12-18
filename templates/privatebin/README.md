# PrivateBin

[PrivateBin](https://privatebin.info) is a minimalist, open-source pastebin where the server has zero knowledge of what you paste. Your browser encrypts each paste with AES-256 before it's sent, and the key travels only in the part of the link after `#`, which browsers never send to a server. Pastes can expire, burn after reading, carry a password and a comment thread, and show as plain text, highlighted code or Markdown. This template self-hosts it on PostgreSQL.

## What gets deployed

- **privatebin** (`privatebin/nginx-fpm-alpine`, the official all-in-one image) on port `8080`, public. Its health check asks PrivateBin's JSON API for a paste that doesn't exist, which passes only once PrivateBin answers from the database. It keeps nothing on disk.
- **postgres** (PostgreSQL) with the `privatebin` database, holding the encrypted pastes, comments, the server salt and the rate limiter. PrivateBin creates its tables on first use.
- **privatebin-settings**, a config with PrivateBin's `conf.php`, mounted at `/srv/cfg`. It points PrivateBin at PostgreSQL through the `STORAGE_*` variables, so the database password stays Sealed, and reads each visitor's address from Ployz's proxy for the rate limit.

## First visit

Open your PrivateBin address from the privatebin service in the Ployz dashboard. There's no account or setup: type your text, pick an expiry, and choose **Create**. Send the whole link, including the part after `#`, to the person who should read it.

## Who can reach it

Anyone with the address can read a paste they have the link to, and create pastes, one every 10 seconds per visitor. That's how PrivateBin works on its own (privatebin.net is open the same way), and it's why there's no Ployz login in front of it: the people you send links to don't have a Ployz account. To limit who can create pastes, set `creators` under `[traffic]` in the **privatebin-settings** config to the addresses of your office or VPN, and deploy.

## Settings

Edit `conf.php` in the **privatebin-settings** config on the privatebin service and deploy. Attachments are off, as upstream ships it; set `fileupload = true` under `[main]` to turn them on. Every option is described in upstream's [conf.sample.php](https://github.com/PrivateBin/PrivateBin/blob/master/cfg/conf.sample.php). Keep the `[model]` and `[model_options]` sections as they are.

## Email

PrivateBin sends no email. Its optional **Email** button opens the visitor's own mail app with the link.

## Links

- [PrivateBin website](https://privatebin.info)
- [PrivateBin on GitHub](https://github.com/PrivateBin/PrivateBin)
- [Configuration wiki](https://github.com/PrivateBin/PrivateBin/wiki/Configuration)
- [Docker image](https://github.com/PrivateBin/docker-nginx-fpm-alpine)
