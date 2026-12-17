import { group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = mariadb("mariadb", { database: "freescout" });

/**
 * The login page is FreeScout's cheapest page that needs PHP and the database. Each visit without a cookie writes a new
 * session file, so the probe keeps one cookie instead of adding a file every 10 seconds.
 */
const loginPage = "curl -fsS -o /dev/null -b /tmp/healthcheck-cookie -c /tmp/healthcheck-cookie http://127.0.0.1/login";

const app = service("freescout", {
  image: "nfrastack/freescout:2.2.29",
  template: { id: "freescout", version },
  healthcheck: { command: loginPage, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DB_TYPE: "mariadb",
    DB_HOST: db.env.MYSQLHOST,
    DB_PORT: db.env.MYSQLPORT,
    DB_NAME: db.env.MYSQLDATABASE,
    DB_USER: db.env.MYSQLUSER,
    DB_PASS: db.env.MYSQLPASSWORD,
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASS: inputRef("ADMIN_PASSWORD"),
    FREESCOUT_APP_TRUSTED_PROXIES: "10.210.0.0/16,fdcd::/16",
  },
});

export default template({
  id: "freescout",
  version,
  appVersion: "1.8",
  name: "FreeScout",
  description: "A help desk and shared inbox for your support email, like Help Scout, on MariaDB.",
  category: "support",
  icon: "freescout",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email you sign in to FreeScout with. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters. Only used to create the admin account; change it later in FreeScout.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("freescout-data", [{ service: "freescout", path: "/data" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("FreeScout", ["freescout", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["freescout", "helpdesk", "shared-inbox", "customer-support", "email", "mariadb"],
  website: "https://freescout.net",
  repository: "https://github.com/freescout-help-desk/freescout",
  docs: "https://github.com/freescout-help-desk/freescout/wiki",
  author: "getployz",
  primaryKeyword: "freescout docker",
  secondaryKeywords: [
    "freescout self hosted",
    "self host freescout",
    "freescout docker compose",
    "freescout hosting",
    "help scout alternative",
    "open source shared inbox",
  ],
  title: "Self-host FreeScout with Docker, the open-source shared inbox",
  summary: "Run FreeScout on MariaDB on a server you rent: your support email in a shared inbox with notes and saved replies, like Help Scout, with no per-user bill.",
  about:
    "FreeScout is an open-source help desk and shared inbox, built to look and work like Help Scout. Mail sent to your support addresses arrives as conversations your team answers from the browser, with assignments, internal notes, saved replies, tags, collision detection so two people don't answer the same email, and a customer history beside each conversation. Customers just get email; they never need an account.\n\nIt suits a small team that answers support by email and wants Help Scout's simplicity without paying per user. This template runs FreeScout on MariaDB with its attachments, settings and modules on a volume. You choose the admin email and password when you install, so there's no default login and no setup wizard.",
  replaces: [
    {
      name: "Help Scout Standard",
      url: "https://www.helpscout.com/pricing/",
      price: "$25 per user a month, billed yearly",
    },
    {
      name: "Zendesk Suite Team",
      url: "https://www.zendesk.com/pricing/",
      price: "$55 per agent a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. FreeScout and MariaDB together use about 400 MB of memory for a small team.",
  },
  firstSteps: [
    "Open your FreeScout address, shown on the freescout service in the dashboard, once the deploy finishes. The first start creates the database, which takes about a minute.",
    "Sign in with the admin email and password you chose at install. Open **Admin** at the top right → **Your Profile** and put in your own name, since customers see it on your replies.",
    "Choose **Manage** → **Mailboxes** → **New Mailbox**, enter your support address and a name, and choose **Create Mailbox**.",
    "In the mailbox's **Connection Settings**, set **Sending Emails** to **SMTP** with your mail provider's server, then **Fetching Emails** with its IMAP server, so mail sent to your support address becomes conversations. Use **Send Test** to check sending.",
    "Choose **New Conversation**, enter a customer's email, a subject and a message, and choose **Send**. Their reply lands in the same conversation, under **Mine** or **Unassigned**.",
  ],
  faqs: [
    {
      q: "Is self-hosted FreeScout free?",
      a: "Yes. FreeScout is open source under the AGPL-3.0, with no limit on users, mailboxes or conversations. You pay your hosting provider for the server. FreeScout sells optional modules, such as Telegram, WhatsApp, a knowledge base or a satisfaction survey, as one-off purchases you install from **Manage** → **Modules**.",
    },
    {
      q: "What is the default FreeScout login?",
      a: "There isn't one. The template creates FreeScout's admin from the email and password you enter at install, on its first start. Change the password later under **Admin** → **Your Profile** → **Change Password**; the install values are used only while the database is empty.",
    },
    {
      q: "Who can open my FreeScout?",
      a: "Only people with a FreeScout account. Anyone with the address sees the sign-in page, and there's no sign-up: the admin invites agents under **Manage** → **Users** → **New User**. Customers never sign in; they talk to you by email. FreeScout keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Why don't my replies or invitations arrive?",
      a: "Each mailbox sends through the method set in its **Connection Settings** → **Sending Emails**, and system emails such as invitations and password resets through **Manage** → **Settings** → **Mail Settings**. Both start on PHP's mail() function, which this image can't deliver, so mail is dropped until you pick **SMTP** and enter your provider's server. FreeScout refuses an SMTP or IMAP server on a private address; to use one, such as a mail server in the same project, set `FREESCOUT_APP_REMOTE_HOST_WHITE_LIST` to its host on the freescout service and deploy.",
    },
    {
      q: "Where does FreeScout keep my data?",
      a: "Conversations, customers, users and settings are in the MariaDB service. Attachments, the configuration FreeScout generated with its app key, and installed modules are on the `freescout-data` volume of the freescout service. Back up both together.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the freescout service in the dashboard, point its DNS at your server, and deploy again. FreeScout reads its address from `APP_URL`, which follows the service's domain, and only answers on that address.",
    },
    {
      q: "How do I back up FreeScout?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `freescout-mariadb-data` and `freescout-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together.",
    },
  ],
  pairsWith: ["chatwoot", "n8n", "invoiceninja"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
};
