import { config, group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = mariadb("mariadb", { database: "glpi" });

const bin = "/var/www/glpi/bin/console";

/**
 * The image installs or updates GLPI's database each time its container starts. This runs the same scripts before each
 * deploy, so the database is ready before the service starts and its start-up run has nothing to do. A fresh install
 * creates four accounts with their names as passwords (glpi, tech, normal, post-only), which GLPI warns about but doesn't
 * make you change; until that's done once, this sets the glpi account's password to the one chosen at install, turns the
 * other three off, then leaves a mark so a later deploy keeps the password. Each deploy points GLPI's links, such as
 * those in its emails, at the service's address.
 */
const setup = [
  "set -euo pipefail",
  "/opt/glpi/entrypoint/init-volumes-directories.sh",
  "/opt/glpi/entrypoint/wait-for-db.sh pre-deploy",
  "/opt/glpi/entrypoint/install.sh",
  'if [ ! -f "$GLPI_CONFIG_DIR/.ployz-accounts-set" ]; then',
  `  ${bin} user:reset_password glpi --password="$GLPI_ADMIN_PASSWORD" --no-interaction`,
  `  for user in tech normal post-only; do ${bin} user:disable "$user" --no-interaction; done`,
  '  touch "$GLPI_CONFIG_DIR/.ployz-accounts-set"',
  "fi",
  `${bin} config:set url_base "$GLPI_URL_BASE" --no-interaction`,
].join("\n");

/** GLPI trusts the forwarded client address and scheme only from proxies listed here, such as Ployz's on its private network. */
const localDefine = `<?php
define('GLPI_TRUSTED_REVERSE_PROXIES', ['PRIVATE_SUBNETS']);
define('GLPI_REVERSE_PROXY_HEADERS', ['X-Forwarded-For', 'X-Forwarded-Proto', 'X-Forwarded-Host']);
`;

/** GLPI's own status page, for the database. It starts a PHP session, so the probe keeps one cookie instead of writing a new session file every 10 seconds. */
const status = `curl -fsS -b /tmp/healthcheck-cookie -c /tmp/healthcheck-cookie 'http://127.0.0.1/status.php?service=db' | grep -q '"status":"OK"'`;

const app = service("glpi", {
  image: "glpi/glpi:12.0",
  template: { id: "glpi", version },
  preDeployCommand: ["bash", "-c", setup],
  preDeployTimeout: 600,
  healthcheck: { command: status, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    GLPI_DB_HOST: db.env.MYSQLHOST,
    GLPI_DB_PORT: db.env.MYSQLPORT,
    GLPI_DB_NAME: db.env.MYSQLDATABASE,
    GLPI_DB_USER: db.env.MYSQLUSER,
    GLPI_DB_PASSWORD: db.env.MYSQLPASSWORD,
    GLPI_URL_BASE: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    GLPI_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    GLPI_SYSTEM_CRON: "1",
  },
});

export default template({
  id: "glpi",
  version,
  appVersion: "12.0",
  name: "GLPI",
  description: "IT service management with a help desk, asset inventory, licenses and contracts, an open-source ServiceNow alternative on MariaDB.",
  category: "support",
  icon: "glpi",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "The password for GLPI's glpi account, at least 8 characters. Only used on the first deploy; change it later in GLPI.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("glpi-data", [{ service: "glpi", path: "/var/glpi" }], { sizeGb: 10 }), ...db.volumes],
  configs: [config("local-define", [{ name: "local_define.php", content: localDefine }], [{ service: "glpi", path: "/var/www/glpi/config" }])],
  groups: [group("GLPI", ["glpi", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["glpi", "itsm", "help desk", "service desk", "asset management", "cmdb", "ticketing", "mariadb"],
  website: "https://glpi-project.org",
  repository: "https://github.com/glpi-project/glpi",
  docs: "https://glpi-user-documentation.readthedocs.io",
  author: "getployz",
  primaryKeyword: "glpi docker",
  secondaryKeywords: [
    "glpi self hosted",
    "glpi docker compose",
    "install glpi",
    "open source itsm",
    "open source service desk",
    "servicenow alternative",
  ],
  title: "Self-host GLPI with Docker, the open-source IT service desk",
  summary: "Run GLPI on MariaDB on a server you rent: tickets, an asset inventory, licenses and contracts for your IT team, without a per-agent bill.",
  about:
    "GLPI is an open-source IT service management tool used by IT teams around the world. People report problems and ask for things through a simple form or by email, and your technicians work them as tickets with SLAs, priorities, tasks, approvals and a knowledge base. Behind the help desk sits an inventory of everything IT looks after: computers, monitors, phones, printers, network gear, software and the licenses, contracts, suppliers and budgets that go with them, with each ticket linked to the items it's about. It also covers problems, changes, projects and reports, all from the browser and in many languages.\n\nIt suits an IT team or a managed service provider that wants ServiceNow or Freshservice features without paying per agent. This template runs GLPI's official image on MariaDB, with GLPI's documents, configuration and its encryption key on a volume, and its automatic actions, such as sending notifications and collecting email, running in the background whether or not anyone has GLPI open. You choose the admin password when you install, and GLPI's other default accounts are turned off.",
  replaces: [
    { name: "Freshservice Starter", url: "https://www.freshworks.com/freshservice/pricing/", price: "$19 per agent a month, billed yearly" },
    { name: "Jira Service Management Standard", url: "https://www.atlassian.com/software/jira/service-management/pricing", price: "$21.50 per agent a month" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your GLPI address, shown on the glpi service in the Ployz dashboard, once the deploy finishes. The first deploy creates the database, which takes about a minute.",
    "Sign in as **glpi** with the admin password you chose at install. The home dashboard shows demonstration data until you have your own; choose **Disable demonstration** to hide it. Open your initials at the top right → **My settings** to set your name, email, language and time zone.",
    "Choose **Administration** → **Users** → **Add**, and create an account for each technician and for each person who reports problems. Give technicians the **Technician** profile under the user's **Authorizations** tab; everyone else keeps **Self-Service**.",
    "Choose **Assistance** → **Create ticket**, enter a title and a description, and choose **Add**. From the ticket, assign a technician under **Actors**, and use **Answer** to reply to the requester or solve it.",
    "Choose **Assets** → **Computers** → **Add**, enter a name and choose **Add** to start your inventory. A ticket's **Items** tab links it to the computers it's about.",
  ],
  faqs: [
    {
      q: "Is self-hosted GLPI free?",
      a: "Yes. GLPI is open source under the GPL-3.0 license, with no limit on technicians, users, tickets or assets. You pay your hosting provider for the server. Teclib', the company behind GLPI, sells support and a hosted version, and some plugins in GLPI's Marketplace are paid.",
    },
    {
      q: "What is the default GLPI login?",
      a: "The account is **glpi**, with the admin password you chose at install. A fresh GLPI also has the accounts tech, normal and post-only, each with its name as the password; the template turns them off on the first deploy, so nobody can sign in with them. Change your password later in **My settings** → **Password**; the install value is used only on the first deploy.",
    },
    {
      q: "Who can open my GLPI?",
      a: "Only people with a GLPI account. Anyone with the address sees the sign-in page, and there's no sign-up: you create accounts under **Administration** → **Users**, or connect GLPI to your directory under **Setup** → **Authentication** (LDAP, Active Directory, CAS or OAuth with a plugin). GLPI keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I get tickets from email and send notifications?",
      a: "GLPI sends no email until you set it up. Under **Setup** → **Notifications**, turn on **Enable notifications** and **Enable email notifications** and choose **Save**. Then open **Email notifications configuration**, enter the **Administrator email address**, set **Way of sending emails** to **SMTP**, fill in your mail provider's **SMTP host**, **Port**, login and password, choose **Save**, and use **Send a test email to the administrator**. To turn emails into tickets, add your support mailbox under **Setup** → **Receivers**. GLPI's automatic actions send queued emails and collect new ones in the background in the glpi service, so mail keeps flowing while nobody has GLPI open; their schedules are under **Setup** → **Automatic actions**. The sign-in page offers **Forgot Password?** only once email notifications are on, and GLPI's logs name the recipient and subject of each email, never its content.",
    },
    {
      q: "Can I add plugins?",
      a: "Yes. Open **Setup** → **Plugins** to browse GLPI's Marketplace, then install and enable a plugin from there, such as Fields, Data Injection or Formcreator. Plugins are saved on the `glpi-data` volume, so they survive a redeploy. Some Marketplace plugins need a GLPI Network subscription.",
    },
    {
      q: "Can I inventory computers automatically?",
      a: "Yes. GLPI has a built-in inventory: install the GLPI Agent on each computer and point it at `https://<your GLPI address>/front/inventory.php`, after turning on **Inventory enabled** under **Administration** → **Inventory**. Each computer then reports its hardware and software, and GLPI creates and updates it in **Assets**.",
    },
    {
      q: "Where does GLPI keep my data?",
      a: "Tickets, assets, users and settings are in the MariaDB service. Uploaded documents, plugins and GLPI's configuration, including the key that encrypts saved passwords such as your mail server's, are on the `glpi-data` volume of the glpi service. Back up both together; without the key, GLPI can't read the passwords it saved.",
    },
    {
      q: "How do I back up GLPI?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `glpi-mariadb-data` and `glpi-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together.",
    },
  ],
  pairsWith: ["zammad", "freescout", "uptime-kuma"],
  license: "GPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 360,
    services: {
      glpi: 131,
      mariadb: 229,
    },
    diskMb: 17,
  },
};
