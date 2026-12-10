# WordPress

WordPress is the open-source CMS behind blogs, company sites, portfolios and WooCommerce shops, with tens of thousands of free themes and plugins. This template runs the official WordPress Docker image with MySQL on your own server.

## What gets deployed

- **wordpress** (`wordpress:7-apache`, PHP 8.3 and Apache) on port `80`, public over HTTPS. Its health check is WordPress's `/wp-admin/install.php`, which answers once WordPress can reach its database.
- **mysql** (`mysql:9.7`, MySQL 9.7 LTS) for posts, pages, users and settings. WordPress recommends MySQL 8.4 or later.
- A 10 GB volume for `wp-content`: your uploads, themes and plugins. The WordPress core comes from the image, so you update WordPress by deploying a newer `wordpress:7-apache` image; a core update WordPress applies by itself is replaced by the image's copy on the next deploy.
- A small config that raises PHP's upload limit from 2 MB to 64 MB, so photos and plugin or theme zips upload.

WordPress's eight security keys and salts are generated once at install, so signed-in users stay signed in across redeploys. WordPress knows it's served over HTTPS behind Ployz, and its site address follows the service's address, so there's no redirect loop or mixed content, and adding your own domain moves the site to it on the next deploy.

## Install

In the Ployz dashboard, choose **Create**, pick WordPress from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First run

Open your WordPress address from the wordpress service in the dashboard. WordPress shows its install form: pick a language, then enter the site title and your admin username, password and email. Whoever fills it in first owns the site, so do it right after the deploy. Then sign in at `/wp-admin`.

WordPress keeps its own accounts, so there's no Ployz login in front of it.

## Email

The image has no mail server, so WordPress doesn't send email (password resets, new-user and comment notifications) until you install an SMTP plugin, such as WP Mail SMTP, and connect it to your email provider.

## Links

- [WordPress documentation](https://wordpress.org/documentation/)
- [Official WordPress Docker image](https://hub.docker.com/_/wordpress)
- [WordPress server requirements](https://wordpress.org/about/requirements/)
