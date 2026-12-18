import { group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = mariadb("mariadb", { database: "espocrm" });

const app = service("espocrm", {
  image: "espocrm/espocrm:10",
  template: { id: "espocrm", version },
  healthcheck: { path: "/api/v1/Settings", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    ESPOCRM_DATABASE_PLATFORM: "Mysql",
    ESPOCRM_DATABASE_HOST: db.env.MYSQLHOST,
    ESPOCRM_DATABASE_PORT: db.env.MYSQLPORT,
    ESPOCRM_DATABASE_NAME: db.env.MYSQLDATABASE,
    ESPOCRM_DATABASE_USER: db.env.MYSQLUSER,
    ESPOCRM_DATABASE_PASSWORD: db.env.MYSQLPASSWORD,
    ESPOCRM_ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    ESPOCRM_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    ESPOCRM_CONFIG_SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

const daemon = service("daemon", {
  image: "espocrm/espocrm:10",
  startCommand: ["docker-daemon.sh"],
  replaceEntrypoint: true,
  healthcheck: { command: ["pgrep", "-f", "daemon.php"], timeoutSeconds: 120 },
  after: ["espocrm"],
});

const both = (path: string) => [
  { service: "espocrm", path },
  { service: "daemon", path },
];

export default template({
  id: "espocrm",
  version,
  requires: ["healthcheck_port"],
  appVersion: "10",
  name: "EspoCRM",
  description: "Open-source CRM for leads, accounts, contacts, opportunities, cases and email, on MariaDB.",
  category: "crm",
  icon: "espocrm",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "The username you sign in to EspoCRM with. Lowercase letters, digits, dots, dashes, underscores and @.",
      required: true,
      default: "admin",
      pattern: "[a-z0-9._@-]+",
      maxLength: 50,
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters. Only used to create the admin account; change it later in EspoCRM.",
      minLength: 8,
    }),
  ],
  services: [app, daemon, db.service],
  volumes: [
    volume("data", both("/var/www/html/data"), { sizeGb: 10, sharedWrites: true }),
    volume("custom", both("/var/www/html/custom"), { sizeGb: 1, sharedWrites: true }),
    volume("client-custom", [{ service: "espocrm", path: "/var/www/html/client/custom" }], { sizeGb: 1 }),
    ...db.volumes,
  ],
  groups: [group("EspoCRM", ["espocrm", "daemon", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["espocrm", "crm", "sales", "leads", "customer-relationship-management", "salesforce-alternative", "mariadb"],
  website: "https://www.espocrm.com",
  repository: "https://github.com/espocrm/espocrm",
  docs: "https://docs.espocrm.com",
  author: "getployz",
  primaryKeyword: "espocrm docker",
  secondaryKeywords: [
    "self host espocrm",
    "espocrm hosting",
    "espocrm docker compose",
    "deploy espocrm",
    "open source crm",
    "salesforce alternative self hosted",
  ],
  title: "Self-host EspoCRM with Docker, the open-source CRM",
  summary: "Run EspoCRM on MariaDB on a server you rent: leads, accounts, contacts, opportunities, cases and shared email, with no per-user bill.",
  about:
    "EspoCRM is an open-source CRM for sales and support teams. You track leads and convert them to accounts, contacts and opportunities, follow deals through a pipeline on a kanban board, log calls, meetings and tasks on a shared calendar, handle customer cases, and send and receive email from inside the CRM. Its Entity Manager and Layout Manager let an admin add fields, relationships and whole new record types from the browser, without code.\n\nIt suits a small or mid-size team that wants a Salesforce or HubSpot style CRM without paying per user or handing its customer list to a vendor. This template runs EspoCRM 10 on MariaDB, with attachments and customizations on volumes and a daemon that runs its scheduled jobs, such as fetching email and sending reminders. You choose the admin username and password when you install.",
  replaces: [
    {
      name: "Salesforce Starter Suite",
      url: "https://www.salesforce.com/sales/pricing/",
      price: "$25 per user a month",
    },
    {
      name: "HubSpot Sales Hub Starter",
      url: "https://www.hubspot.com/pricing/sales",
      price: "$20 per seat a month billed monthly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. EspoCRM, its daemon and MariaDB together use well under 1 GB for a small team.",
  },
  firstSteps: [
    "Open your EspoCRM address, shown on the espocrm service in the dashboard, once the deploy finishes. The first start creates the database, which takes about a minute.",
    "Sign in with the admin username and password you chose at install.",
    "Open the menu at the top right → **Administration** → **Settings**, set your time zone and date format on the **Locale** tab, and choose **Save**. Your currency is under **Administration** → **Currency**.",
    "Choose **Leads** in the left menu → **Create Lead**, enter a name, account name and email, and choose **Save**. When the lead is ready to buy, choose **Convert**, tick **Account**, **Contact** and **Opportunity**, enter the opportunity's amount and close date, and choose **Convert** to make all three in one step.",
    "Choose **Opportunities** and switch to the **Kanban** view with the button at the right to follow the deal through each stage.",
  ],
  faqs: [
    {
      q: "Is self-hosted EspoCRM free?",
      a: "Yes. EspoCRM is open source under the AGPL-3.0 or later, with no limit on users or records. You pay your hosting provider for the server. EspoCRM sells optional extensions, such as Sales Pack, Advanced Pack and Google integration, which you upload under **Administration** → **Extensions**.",
    },
    {
      q: "What is the default EspoCRM login?",
      a: "There isn't one. The template creates EspoCRM's admin from the username and password you enter at install, on its first start. Change the password later from your name at the top right → **Change Password**; the install values are used only while the database is empty.",
    },
    {
      q: "Who can open my EspoCRM?",
      a: "Only people with an EspoCRM account. Anyone with the address sees the sign-in page, and there's no sign-up: the admin adds users under **Administration** → **Users**, with roles and teams that set what each can see. EspoCRM keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email, so EspoCRM can't send emails, reminders or password-recovery links until you add a mail server. Open **Administration** → **Outbound Emails**, enter your provider's SMTP server, port, username and password, and choose **Save**; **Send Test Email** checks it. To pull customer email into the CRM, add an IMAP account under **Administration** → **Group Email Accounts** or under your own **Email Accounts**.",
    },
    {
      q: "What does the daemon service do?",
      a: "It runs EspoCRM's scheduled jobs: fetching email, sending reminders and mass email, and cleanup. It's EspoCRM's own replacement for a cron job, with the same data and customizations as the espocrm service. See them under **Administration** → **Scheduled Jobs**.",
    },
    {
      q: "Where does EspoCRM keep my data?",
      a: "Records, users and email are in the mariadb service. EspoCRM's configuration, attachments and logs are on the `data` volume, and customizations you make in the Entity Manager, Layout Manager or with extensions are on the `custom` and `client-custom` volumes, so they stay through redeploys.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the espocrm service in the dashboard, point its DNS at your server, and deploy again. EspoCRM builds links in emails and notifications from `ESPOCRM_CONFIG_SITE_URL`, which follows the service's domain on each start.",
    },
    {
      q: "How do I update EspoCRM?",
      a: "The template follows EspoCRM 10, so each deploy picks up its latest 10.x release, and EspoCRM upgrades its database on start. Don't use **Administration** → **Upgrade**: it writes new files into the container, which a redeploy replaces with the image's own.",
    },
    {
      q: "How do I back up EspoCRM?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `espocrm-mariadb-data`, `espocrm-data`, `espocrm-custom` and `espocrm-client-custom` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore them together.",
    },
  ],
  pairsWith: ["dolibarr", "mautic", "n8n", "mariadb"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 116,
    services: {
      espocrm: 68,
      daemon: 13,
      mariadb: 35,
    },
    diskMb: 11,
  },
};
