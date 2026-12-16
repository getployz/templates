import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["wordpress", "cms", "blog", "website", "php", "mysql"],
  website: "https://wordpress.org",
  repository: "https://github.com/WordPress/WordPress",
  docs: "https://wordpress.org/documentation/",
  author: "getployz",
  primaryKeyword: "self host wordpress",
  secondaryKeywords: [
    "deploy wordpress docker",
    "wordpress docker",
    "wordpress self hosted",
    "deploy wordpress",
    "wordpress docker compose",
  ],
  title: "Self-host WordPress with Docker on your own server",
  summary: "Deploy WordPress from its official Docker image with MySQL on a server you rent, with HTTPS, kept uploads and plugins, and no hosting plan's limits.",
  about: "WordPress runs more of the web than any other CMS: blogs, company sites, portfolios and shops with WooCommerce, with tens of thousands of free themes and plugins.\n\nSelf-hosting suits you if you want any plugin or theme, storage you can grow as needed, and your site's files and database on a server you control, for the price of a small server. This template runs the official WordPress image (PHP 8.3 and Apache) with MySQL, keeps your uploads, themes and plugins on a volume, serves it over HTTPS, and generates WordPress's security keys once so sign-ins survive redeploys.",
  replaces: [
    {
      name: "WordPress.com Business",
      url: "https://wordpress.com/pricing/",
      price: "$25 a month billed yearly, or $40 monthly, with 50 GB of storage",
    },
    {
      name: "WordPress.com Personal",
      url: "https://wordpress.com/pricing/",
      price: "$4 a month billed yearly, or $9 monthly, with 6 GB of storage",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your WordPress address, shown on the wordpress service in the dashboard, as soon as the deploy finishes.",
    "Go through WordPress's install form: pick a language, then enter your site title and the username, password and email of your admin account. Whoever fills it in first owns the site, so do it right away.",
    "Sign in at `/wp-admin` with the account you just made.",
    "Pick a theme under **Appearance** → **Themes**, then write your first post or page.",
  ],
  faqs: [
    {
      q: "Is self-hosted WordPress free?",
      a: "Yes. WordPress is open source under the GPL, and so are most themes and plugins, so the software costs nothing. You pay for the server, and for any premium plugins you choose.",
    },
    {
      q: "Can I install plugins and themes?",
      a: "Yes, from **Plugins** → **Add Plugin** and **Appearance** → **Themes** as on any WordPress. They're kept on the WordPress volume with your uploads, so they survive redeploys. You can upload a plugin or theme zip of up to 64 MB.",
    },
    {
      q: "How does WordPress itself get updated?",
      a: "The WordPress core comes from the official `wordpress:7-apache` image, so you update it by deploying a newer image of that track, which Ployz offers on the wordpress service. A core update WordPress applies by itself lives only in the running container and is replaced by the image's copy on the next deploy. Plugins and themes are on the volume and update from WordPress's own **Updates** screen, as usual.",
    },
    {
      q: "Will WordPress send email, such as password resets?",
      a: "Not until you set it up. The image has no mail server, so WordPress's emails, including password resets and comment notifications, aren't sent. Install an SMTP plugin, such as WP Mail SMTP, and connect it to your email provider. Keep your admin password somewhere safe until then.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the wordpress service in the dashboard and deploy. WordPress takes its site address from the service's address, so it moves to your domain on that deploy. Links already written into posts keep the old address, which still works.",
    },
    {
      q: "Who can open my WordPress?",
      a: "Anyone with the address, as for any public website. WordPress keeps its own accounts at `/wp-admin`, so there's no Ployz login in front of it. Until you finish the install form, whoever opens the address first can claim the site.",
    },
  ],
  license: "GPL-2.0-or-later",
  verified: "2026-12-16",
  pairsWith: ["umami", "mysql", "n8n"],
};

import { config, group, hex, mysql, service, template, volume } from "../../src/helpers.ts";

const db = mysql("mysql", { database: "wordpress" });

const phpSettings = config(
  "wordpress-php",
  [{ name: "uploads.ini", content: "upload_max_filesize = 64M\npost_max_size = 72M\n" }],
  [{ service: "wordpress", path: "/usr/local/etc/php/ployz.d" }],
);

const app = service("wordpress", {
  image: "wordpress:7-apache",
  template: { id: "wordpress", version: 4 },
  healthcheck: { path: "/wp-admin/install.php", port: 80, timeoutSeconds: 120 },
  public: { port: 80 },
  env: {
    WORDPRESS_DB_HOST: `${db.env.MYSQLHOST}:${db.env.MYSQLPORT}`,
    WORDPRESS_DB_USER: db.env.MYSQLUSER,
    WORDPRESS_DB_PASSWORD: db.env.MYSQLPASSWORD,
    WORDPRESS_DB_NAME: db.env.MYSQLDATABASE,
    WORDPRESS_AUTH_KEY: hex(32),
    WORDPRESS_SECURE_AUTH_KEY: hex(32),
    WORDPRESS_LOGGED_IN_KEY: hex(32),
    WORDPRESS_NONCE_KEY: hex(32),
    WORDPRESS_AUTH_SALT: hex(32),
    WORDPRESS_SECURE_AUTH_SALT: hex(32),
    WORDPRESS_LOGGED_IN_SALT: hex(32),
    WORDPRESS_NONCE_SALT: hex(32),
    WP_HOME: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WORDPRESS_CONFIG_EXTRA: "define('WP_HOME', getenv('WP_HOME')); define('WP_SITEURL', getenv('WP_HOME'));",
    PHP_INI_SCAN_DIR: ":/usr/local/etc/php/ployz.d",
  },
});

export default template({
  id: "wordpress",
  version: 4,
  requires: ["healthcheck_port"],
  appVersion: "7",
  name: "WordPress",
  description: "The official WordPress image with MySQL, served over HTTPS, with uploads, themes and plugins kept on a volume.",
  category: "cms",
  icon: "wordpress",
  services: [app, db.service],
  volumes: [
    volume("wordpress-data", [{ service: "wordpress", path: "/var/www/html/wp-content" }], { sizeGb: 10 }),
    ...db.volumes,
  ],
  configs: [phpSettings],
  groups: [group("WordPress", ["wordpress", "mysql"])],
});
