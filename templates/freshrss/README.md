# FreshRSS

FreshRSS is a self-hosted feed aggregator: follow RSS and Atom feeds, and even sites without a feed, from one reader with categories, filters, labels and extensions, for one person or several. This template self-hosts FreshRSS on PostgreSQL.

## What gets deployed

- **freshrss** (`freshrss/freshrss:1`) on port `80`, public, with FreshRSS's own `cli/health.php` check. A cron job in the container refreshes every feed at 1 and 31 minutes past each hour (`CRON_MIN`). Its configuration (`config.php`, per-user settings, favicons and caches) is on the **freshrss-data** volume.
- **postgres** (PostgreSQL) for feeds, articles and labels.

On the first start, the image's own installer (`FRESHRSS_INSTALL`) sets FreshRSS up on PostgreSQL with the API turned on, and `FRESHRSS_USER` creates the admin account. Both are skipped on later starts.

## Install inputs

- **Admin username** and **Admin password**: FreshRSS creates this admin account on its first start. The image passes the password through a shell, so it's limited to letters A to Z, numbers and symbols, and can't contain spaces, backslashes, `*`, `?` or `[`, or start with a dash. Change it later under ⚙️ → **Profile**.

## First sign-in

Open your FreshRSS address from the freshrss service in the Ployz dashboard and sign in with the admin account from the install form. FreshRSS keeps its own accounts, so there's no Ployz login in front of it. Sign-up is closed, because FreshRSS turns its registration form off once it has one account; add people under **Administration** → **Manage users**.

## Mobile apps

Set an **API password** under ⚙️ → **Profile**, then sign in to a Google Reader or Fever client (Reeder, NetNewsWire, Readrops, FeedMe and others) with your FreshRSS address, your username and that password. The profile page links to the API addresses.

## Email

The template doesn't set up email, and FreshRSS sends none by default, so there's no password-reset link. An admin sets a new password for any user by choosing them under **Administration** → **Manage users**.

## Links

- [FreshRSS documentation](https://freshrss.github.io/FreshRSS/)
- [FreshRSS Docker image](https://github.com/FreshRSS/FreshRSS/tree/edge/Docker)
- [FreshRSS on GitHub](https://github.com/FreshRSS/FreshRSS)
