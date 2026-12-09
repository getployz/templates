# Ghost

Ghost is a publishing platform for blogs, newsletters and paid memberships. This template runs it with MySQL, keeps your images and themes on a persistent volume, and sets the site URL to your app's public domain.

## What gets deployed

- **ghost** (`ghost:6-alpine`) exposed on port `2368` with persistent `/var/lib/ghost/content` volume.
- **ghost-mysql** (`mysql:9`) wired over private networking.
- **ghost-content** and **ghost-mysql-data** persistent volumes.

## Install

In the Ployz dashboard, choose **Create**, pick Ghost from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Ghost address from the service in the Ployz dashboard and add `/ghost` to it. Choose **Continue with Ployz**, then create the Ghost owner account, which Ghost asks for on that first visit.

Only Ghost Admin (`/ghost` and its Admin API) needs the Ployz login. Your site, member sign-up and search stay open to everyone.

## Install via CLI

```bash
ployz template install ghost
ployz deploy
```
