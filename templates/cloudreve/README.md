# Cloudreve

Cloudreve is a light self-hosted cloud drive. Each user gets a drive in the browser to upload, preview, play, tag and share files, with share links, WebDAV, offline downloads, storage quotas per group and extra storage such as S3. This template runs Cloudreve's community edition on PostgreSQL and Redis.

## What gets deployed

- **cloudreve** (`cloudreve/cloudreve:v4`) on port `5212`, public, with Cloudreve's `/api/v4/site/ping` check.
- **cloudreve-data**, a 25 GB volume with your uploaded files, thumbnails and Cloudreve's `conf.ini`.
- **postgres** (PostgreSQL) for users, folders, shares and settings.
- **redis** (Redis) for sessions and Cloudreve's cache.

## First sign-in

Open your Cloudreve address from the cloudreve service in the Ployz dashboard, choose **Sign up** and create your account. The first account becomes the admin. Cloudreve keeps its own accounts, so there's no Ployz login in front of it.

## Closing sign-up

Anyone with the address can sign up while it's open, and every new user gets a drive with the default group's quota. Once your account exists, choose **Dashboard** in the sidebar, then **Settings** → **User session**, turn off **Accept new signups** and choose **Save**. Add people yourself under **Dashboard** → **Users**.

## Email

The template doesn't set up email. Without it, new accounts need no confirmation and **Forgot password** sends nothing; Cloudreve logs only that a send failed, never the reset link. The admin resets a password under **Dashboard** → **Users**. To send mail, fill in SMTP under **Dashboard** → **Settings** → **Email**.

## Settings

The database, Redis and session secret come from `CR_CONF_*` variables on the cloudreve service. Everything else, including the site URL, storage policies and email, is set in Cloudreve's admin **Dashboard** and kept in PostgreSQL. `CR_SETTING_DEFAULT_siteURL` only sets the site URL on the first start.

## Links

- [Cloudreve documentation](https://docs.cloudreve.org/en/)
- [Cloudreve on GitHub](https://github.com/cloudreve/cloudreve)
