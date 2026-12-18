import { group, hex, input, inputRef, mariadb, ref, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = mariadb("mariadb", { database: "dolibarr" });

const database = {
  DOLI_DB_TYPE: "mysqli",
  DOLI_DB_HOST: db.env.MYSQLHOST,
  DOLI_DB_HOST_PORT: db.env.MYSQLPORT,
  DOLI_DB_NAME: db.env.MYSQLDATABASE,
  DOLI_DB_USER: db.env.MYSQLUSER,
  DOLI_DB_PASSWORD: db.env.MYSQLPASSWORD,
};

/**
 * The sign-in page is Dolibarr's cheapest page that reads the database. With the database down Dolibarr answers 202, so
 * the probe wants exactly 200, and it keeps one cookie so it doesn't leave a PHP session every 10 seconds.
 */
const signInPage = "curl -s -o /dev/null -w '%{http_code}' -b /tmp/healthcheck-cookie -c /tmp/healthcheck-cookie http://127.0.0.1/index.php | grep -qx 200";

/**
 * The image upgrades the database only while the documents volume has no install.lock, and Dolibarr sends every page to
 * its locked installer once the files are a patch ahead of the database. So each start drops that lock, letting the
 * image upgrade and lock again, and first locks the installer pages in the container itself.
 */
const start = "touch /var/www/html/install.lock && rm -f /var/www/documents/install.lock && exec docker-run.sh apache2-foreground";

const app = service("dolibarr", {
  image: "dolibarr/dolibarr:24",
  template: { id: "dolibarr", version },
  startCommand: ["sh", "-c", start],
  replaceEntrypoint: true,
  healthcheck: { command: signInPage, timeoutSeconds: 600 },
  public: { port: 80 },
  env: {
    ...database,
    DOLI_URL_ROOT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DOLI_INSTANCE_UNIQUE_ID: { value: hex(16), exported: true },
    DOLI_CRON_KEY: { value: secret(32, "a-zA-Z0-9"), exported: true },
    DOLI_ENABLE_MODULES: "Cron",
    DOLI_ADMIN_LOGIN: inputRef("ADMIN_LOGIN"),
    DOLI_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const cron = service("cron", {
  image: "dolibarr/dolibarr:24",
  healthcheck: { command: ["pgrep", "-x", "cron"], timeoutSeconds: 300 },
  env: {
    ...database,
    DOLI_URL_ROOT: `https://${ref("dolibarr", "PLOYZ_PUBLIC_DOMAIN")}`,
    DOLI_INSTANCE_UNIQUE_ID: ref("dolibarr", "DOLI_INSTANCE_UNIQUE_ID"),
    DOLI_CRON: "1",
    DOLI_CRON_KEY: ref("dolibarr", "DOLI_CRON_KEY"),
    DOLI_CRON_USER: "firstadmin",
  },
});

const both = (path: string) => [
  { service: "dolibarr", path },
  { service: "cron", path },
];

export default template({
  id: "dolibarr",
  version,
  requires: ["long_healthcheck"],
  appVersion: "24",
  name: "Dolibarr",
  description: "Open-source ERP and CRM for small businesses: customers, quotes, orders, invoices, stock and more, on MariaDB.",
  category: "business",
  icon: "dolibarr",
  inputs: [
    input.string("ADMIN_LOGIN", {
      label: "Admin login",
      hint: "The login you sign in to Dolibarr with. Letters, digits, dots, dashes and underscores.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9._-]+",
      maxLength: 50,
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters, with no spaces, *, ? or [. Only used to create the admin account; change it later in Dolibarr.",
      minLength: 8,
      maxLength: 128,
      pattern: "[^\\s*?\\[]+",
    }),
  ],
  services: [app, cron, db.service],
  volumes: [
    volume("documents", both("/var/www/documents"), { sizeGb: 10, sharedWrites: true }),
    volume("custom", both("/var/www/html/custom"), { sizeGb: 1, sharedWrites: true }),
    ...db.volumes,
  ],
  groups: [group("Dolibarr", ["dolibarr", "cron", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["dolibarr", "erp", "crm", "invoicing", "accounting", "inventory", "small-business", "mariadb"],
  website: "https://www.dolibarr.org",
  repository: "https://github.com/Dolibarr/dolibarr",
  docs: "https://wiki.dolibarr.org",
  author: "getployz",
  primaryKeyword: "dolibarr docker",
  secondaryKeywords: [
    "self host dolibarr",
    "dolibarr hosting",
    "dolibarr docker compose",
    "deploy dolibarr",
    "open source erp",
    "self-hosted crm and invoicing",
  ],
  title: "Self-host Dolibarr with Docker, the open-source ERP and CRM",
  summary: "Run Dolibarr ERP & CRM on MariaDB on a server you rent: customers, quotes, orders, invoices, stock and projects, with no per-user bill.",
  about:
    "Dolibarr is an open-source ERP and CRM for freelancers, small businesses and associations. You keep customers, suppliers and contacts, send quotes, take orders, issue invoices and record payments, and add stock, products and services, projects and timesheets, expense reports, leave, members, point of sale, manufacturing and bookkeeping as you need them. Each area is a module you switch on, so it starts small and grows with you.\n\nIt suits a small business that wants one place for its sales and paperwork without a monthly fee per user or its customer list in someone else's cloud. This template runs Dolibarr 24 on MariaDB, with its documents and add-on modules on volumes and a second container that runs its scheduled jobs. You choose the admin login and password when you install.",
  replaces: [
    {
      name: "Zoho Books Standard",
      url: "https://www.zoho.com/us/books/pricing/",
      price: "$15 a month billed yearly",
    },
    {
      name: "Odoo Online Standard",
      url: "https://www.odoo.com/pricing",
      price: "$31.10 per user a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Dolibarr, its scheduler and MariaDB together use well under 1 GB for a small team.",
  },
  firstSteps: [
    "Open your Dolibarr address, shown on the dolibarr service in the dashboard, once the deploy finishes. The first start creates the database, which takes two or three minutes.",
    "Sign in with the admin login and password you chose at install.",
    "Dolibarr opens on its setup page. Choose **Company/Organization**, enter your company name, main currency and country, and choose **Save**; the country sets your tax rules.",
    "Choose **Modules/Applications** and switch on what you use, such as **Third Parties**, **Proposals**, **Invoices** and **Products**. Each one adds its own menu at the top.",
    "Choose **Third parties** → **New Customer**, enter a name and email, and choose **Create third party**. Then choose **Billing | Payment** → **New invoice**, pick the customer and the payment terms, and choose **Create draft**. Add a line with a description and price, choose **Add**, then **Validate** and **Yes**: Dolibarr numbers the invoice and lists its PDF under **Linked files**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Dolibarr free?",
      a: "Yes. Dolibarr is open source under the GPL-3.0 or later, with no limit on users, customers or invoices. You pay your hosting provider for the server. Extra modules from the DoliStore marketplace are optional, and some are paid.",
    },
    {
      q: "What is the default Dolibarr login?",
      a: "There isn't one. The template creates Dolibarr's admin from the login and password you enter at install, on its first start. Change the password later from your name at the top right → **Modify** → **Change password**; the install values are used only while the database is empty.",
    },
    {
      q: "Who can open my Dolibarr?",
      a: "Only people with a Dolibarr account. Anyone with the address sees the sign-in page, and there's no sign-up: the admin adds users under **Users & Groups** → **New user** and sets what each may see. Dolibarr keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email, and this image has no mail program, so Dolibarr can't send invoices, reminders or password resets by email until you add a mail server. Open **Home** → **Setup** → **Emails**, choose **Edit**, set the sending method to **SMTP/SMTPS socket library** with your provider's server, port, login and password, and choose **Save**; **Send a test email** checks it.",
    },
    {
      q: "What does the cron service do?",
      a: "It runs Dolibarr's scheduled jobs every five minutes, such as recurring invoices, email reminders and cleanup, as the first admin and with the same documents and modules as the dolibarr service. The template switches on Dolibarr's **Scheduled jobs** module at install, so they're listed under **Home** → **Admin Tools** → **Scheduled jobs**. Leave the security key on the module's setup page as it is: the cron service signs its runs with the `DOLI_CRON_KEY` the template generated.",
    },
    {
      q: "Where does Dolibarr keep my data?",
      a: "Customers, invoices, products and settings are in the mariadb service. Generated PDFs, attached files and logos are on the `documents` volume, and add-on modules you install are on the `custom` volume; both are shared by the dolibarr and cron services. The template generates `DOLI_INSTANCE_UNIQUE_ID`, which Dolibarr uses to encrypt saved passwords and keys; keep it, or they stop working.",
    },
    {
      q: "Can I install modules from DoliStore?",
      a: "Yes. Download a module's zip from DoliStore, then open **Home** → **Setup** → **Modules/Applications** → **Deploy/install external app/module** and upload it. It lands on the `custom` volume, so it stays through redeploys. Then switch it on in the module list.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the dolibarr service in the dashboard, point its DNS at your server, and deploy again. Dolibarr builds its links from `DOLI_URL_ROOT`, which follows the service's domain on each start.",
    },
    {
      q: "How do I update Dolibarr?",
      a: "The template follows Dolibarr 24, so each deploy picks up its latest 24.0.x release. On start, Dolibarr's image compares its version with the database's, saves a dump of the database to the documents volume, and runs Dolibarr's upgrade when the database is older. Move to a newer line such as Dolibarr 25 when this template does.",
    },
    {
      q: "How do I back up Dolibarr?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `dolibarr-mariadb-data`, `dolibarr-documents` and `dolibarr-custom` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore them together. Dolibarr can also export a database dump from **Home** → **Admin Tools** → **Backup**.",
    },
  ],
  pairsWith: ["espocrm", "kimai", "paperless-ngx", "n8n", "mariadb"],
  license: "GPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 128,
    services: {
      dolibarr: 99,
      cron: 1,
      mariadb: 28,
    },
    diskMb: 16,
  },
};
