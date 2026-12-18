import { config, group, mariadb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 2;
const webroot = "/var/www/html";
const state = `${webroot}/config`;

const db = mariadb("mariadb", { database: "matomo", settings: { "max-allowed-packet": "64M" } });

const commonConfig = `; <?php exit; ?> DO NOT REMOVE THIS LINE
[General]
assume_secure_protocol = 1
force_ssl = 1
proxy_client_headers[] = HTTP_X_FORWARDED_FOR
proxy_host_headers[] = HTTP_X_FORWARDED_HOST
`;

const diConfig = `<?php
return [
    'path.geoip2' => '${state}/ployz/geoip/',
    'fileintegrity.ignore' => Piwik\\DI::add(['config/ployz/*', 'matomo-plugins/*']),
];
`;

const start = [
  "#!/bin/sh",
  "set -e",
  "cd /var/www/html",
  "mkdir -p config/ployz/plugins config/ployz/geoip config/ployz/user",
  "cp -n misc/user/index.html config/ployz/user/",
  "cp /etc/matomo/common.config.ini.php /etc/matomo/config.php config/",
  "rm -rf matomo-plugins misc/user",
  "ln -s config/ployz/plugins matomo-plugins",
  "ln -s ../config/ployz/user misc/user",
  "chown -R www-data:www-data config",
  'su -s /bin/sh www-data -c "php console core:create-security-files" >/dev/null',
  "cp plugins/.htaccess config/ployz/plugins/.htaccess",
  "installed() { grep -qs '^\\[database\\]' config/config.ini.php; }",
  'if installed; then su -s /bin/sh www-data -c "php console core:update --yes" || true; fi',
  '(while true; do if installed; then su -s /bin/sh www-data -c "php console core:archive" || true; fi; sleep 3600; done) &',
  "exec apache2-foreground",
  "",
].join("\n");

const app = service("matomo", {
  image: "matomo:6-apache",
  template: { id: "matomo", version },
  startCommand: ["sh", "/etc/matomo/start.sh"],
  replaceEntrypoint: false,
  healthcheck: { path: "/", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    MATOMO_DATABASE_HOST: db.env.MYSQLHOST,
    MATOMO_DATABASE_USERNAME: db.env.MYSQLUSER,
    MATOMO_DATABASE_PASSWORD: db.env.MYSQLPASSWORD,
    MATOMO_DATABASE_DBNAME: db.env.MYSQLDATABASE,
    MATOMO_DATABASE_SCHEMA: "Mariadb",
    MATOMO_PLUGIN_DIRS: `${webroot}/matomo-plugins;matomo-plugins`,
    MATOMO_PLUGIN_COPY_DIR: `${webroot}/matomo-plugins/`,
    PHP_MEMORY_LIMIT: "512M",
  },
});

export default template({
  id: "matomo",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6",
  name: "Matomo",
  description: "Open-source web analytics, the Google Analytics alternative you own, on MariaDB with hourly report archiving.",
  category: "analytics",
  icon: "matomo",
  services: [app, db.service],
  volumes: [volume("matomo-data", [{ service: "matomo", path: state }]), ...db.volumes],
  configs: [
    config(
      "settings",
      [
        { name: "common.config.ini.php", content: commonConfig },
        { name: "config.php", content: diConfig },
        { name: "start.sh", content: start },
      ],
      [{ service: "matomo", path: "/etc/matomo" }],
    ),
  ],
  groups: [group("Matomo", ["matomo", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["matomo", "piwik", "web analytics", "google analytics alternative", "privacy", "gdpr", "mariadb"],
  website: "https://matomo.org",
  repository: "https://github.com/matomo-org/matomo",
  docs: "https://matomo.org/docs/",
  author: "getployz",
  primaryKeyword: "matomo docker",
  secondaryKeywords: [
    "self host matomo",
    "matomo docker compose",
    "matomo self hosted",
    "matomo on premise",
    "google analytics alternative",
    "open source web analytics",
  ],
  title: "Self-host Matomo with Docker, the open-source Google Analytics alternative",
  summary: "Run Matomo on MariaDB on a server you rent: full web analytics with goals, funnels and real-time visits, where you own every visitor record.",
  about:
    "Matomo (formerly Piwik) is the most widely used open-source web analytics platform. It tracks pageviews, visitors, referrers, campaigns, goals, ecommerce and events, with a real-time visitor log, dashboards you arrange yourself, and scheduled email reports. Its data stays in your own database, so you can turn off cookies, anonymise IP addresses, and keep visitor data out of other companies' hands for GDPR.\n\nIt suits a business, agency or public body that wants Google Analytics-style reports without sending visitor data to Google. This template runs the official Matomo image on MariaDB. Matomo's own install wizard is the first run, with the database step filled in for you. The template archives reports every hour in the background, keeps your settings, Marketplace plugins and the free geolocation database on a volume, and takes Matomo's code from the image, so a deploy picks up new Matomo 6 releases and upgrades the database.",
  replaces: [
    {
      name: "Matomo Cloud (Essential)",
      url: "https://matomo.org/pricing/",
      price: "€22 a month for 50,000 hits",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. That's plenty for sites with up to a few hundred thousand pageviews a month.",
  },
  firstSteps: [
    "Open your Matomo address, shown on the matomo service in the dashboard, once the deploy finishes. Matomo opens on its install wizard.",
    "Choose **Next** through **Welcome** and **System Check**. On **Database Setup**, the server, login, password and database name are already filled in from the mariadb service, so choose **Next** again, then **Next** after Matomo creates its tables.",
    "Create your **Superuser**, the admin account you sign in with, then **Set up a Website** with its name and address. Do this right after the deploy: the wizard stays open to anyone with the address until it's done.",
    "Copy the **JavaScript Tracking Code** into the `<head>` of every page on your site, then finish the wizard and sign in.",
    "Visit your site. The visit shows under **Visitors** → **Visits Log** within seconds, and in the dashboard's reports once Matomo archives them.",
  ],
  faqs: [
    {
      q: "Is self-hosted Matomo free?",
      a: "Yes. Matomo On-Premise is open source under the GPL v3, with no limit on websites, users or pageviews. You pay only for the server. Matomo sells paid plugins, such as heatmaps, session recordings and funnels, in its Marketplace, and a hosted Matomo Cloud.",
    },
    {
      q: "Who can open my Matomo?",
      a: "Anyone with the address reaches Matomo's sign-in page, and your sites' visitors send their tracking requests to it, so there's no Ployz login in front of it. Matomo keeps its own users: add people under **Administration** → **System** → **Users** and give each one view, write or admin access to the websites they need. Until you finish the install wizard, anyone with the address can, so finish it right after the deploy.",
    },
    {
      q: "How are reports archived?",
      a: "The matomo service runs Matomo's `core:archive` every hour in the background, which builds the reports for every website, as Matomo recommends. Matomo also archives today's reports when you open them in the browser, so small sites see fresh numbers at once. For a busy site, turn that off under **Administration** → **System** → **General settings** → **Archiving settings** and let the hourly run do the work.",
    },
    {
      q: "Where does Matomo keep my data?",
      a: "Every visit and every report lives in the MariaDB service. The `matomo-data` volume holds Matomo's `config.ini.php` (your database connection, trusted hostnames and mail settings), plugins you install from the Marketplace, the geolocation database and a custom logo. Matomo's own code comes from the image on each deploy. Back up both MariaDB and that volume.",
    },
    {
      q: "How do I update Matomo?",
      a: "The template follows Matomo 6, so each deploy picks up the newest Matomo 6 release. The matomo service upgrades the database itself when it starts, before it serves requests. Matomo's own **one-click update** in the browser can't stick, since the code comes from the image; deploy again instead.",
    },
    {
      q: "Can I install plugins from the Marketplace?",
      a: "Yes. Go to **Administration** → **Platform** → **Marketplace**, install a plugin and activate it. Installed plugins are kept on the `matomo-data` volume, so they survive deploys. Paid plugins need a license key, which you enter on the same page.",
    },
    {
      q: "How do I set up email?",
      a: "Matomo sends password resets, user invitations and scheduled reports by email, and until you set a mail server those emails fail. Open **Administration** → **System** → **General settings** → **Email server settings**, enter your SMTP server and save. Matomo keeps the setting in `config.ini.php` on the volume.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the matomo service in the dashboard and deploy, then add it under **Administration** → **System** → **General settings** → **Trusted Matomo Hostname**, or Matomo refuses to sign you in on it. Update the tracking code on your sites to the new address.",
    },
    {
      q: "Does Matomo show where visitors come from?",
      a: "Yes. The install wizard sets up DB-IP's free city geolocation database, and Matomo updates it monthly. It lives on the volume, so a deploy doesn't download it again. The wizard also anonymises the last two bytes of each visitor's IP address by default; change that under **Administration** → **Privacy** → **Anonymize data**.",
    },
  ],
  license: "GPL-3.0-or-later",
  verified: "2026-12-17",
  pairsWith: ["wordpress", "ghost", "umami", "rybbit"],
};
