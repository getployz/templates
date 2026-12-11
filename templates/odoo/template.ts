import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["odoo", "erp", "crm", "accounting", "inventory", "business", "postgres"],
  website: "https://www.odoo.com",
  repository: "https://github.com/odoo/odoo",
  docs: "https://www.odoo.com/documentation/master/administration/on_premise.html",
  author: "getployz",
  primaryKeyword: "odoo docker",
  secondaryKeywords: [
    "odoo docker",
    "odoo docker compose",
    "odoo hosting",
    "self host odoo",
    "deploy odoo",
    "open source erp",
  ],
  title: "Self-host Odoo with Docker: open-source ERP and CRM",
  summary: "Run Odoo Community from its official Docker image with PostgreSQL on a server you rent: the open-source ERP with CRM, Sales, Invoicing and Inventory apps.",
  about: "Odoo is a suite of business apps that share one database: CRM, Sales, Invoicing, Inventory, Purchase, Project, Website, eCommerce, Point of Sale, Manufacturing and dozens more. You install only the apps you need from inside Odoo and add others as the business grows, instead of paying for and connecting a separate tool for each.\n\nThis template runs **Odoo Community**, the free, open-source (LGPL) edition, from Odoo's official Docker image. Enterprise-only apps and features such as Studio, full Accounting and the mobile apps aren't part of it. The deploy creates your database and your admin account from the email and password you choose at install, so the address opens straight on Odoo's sign-in page.",
  replaces: [
    {
      name: "Odoo Online Standard",
      url: "https://www.odoo.com/pricing",
      price: "$31.10 per user a month billed yearly, or $38.90 monthly (regular US rates, after the first-year discount)",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Odoo address, shown on the odoo service in the dashboard, once the deploy finishes. The first deploy takes a few minutes while it creates the database.",
    "Sign in with the admin email and password you chose at install.",
    "Open **Apps** and choose **Activate** on the first app you need, such as **CRM** or **Sales**.",
    "Create your first record, such as a lead in **CRM** with **New**, then invite your team under **Settings** → **Users**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Odoo free, and how is Community different from Enterprise?",
      a: "Odoo Community is open source under the LGPL, with no limit on users or apps, so you pay only for the server. Odoo Enterprise, with Studio, full Accounting and the mobile apps, needs a paid Odoo subscription and isn't part of this template.",
    },
    {
      q: "How is this different from running Odoo with Docker Compose?",
      a: "It runs the same official `odoo` image and PostgreSQL that the usual `docker-compose.yml` does, without the file. Ployz generates the database and master passwords, puts Odoo on HTTPS at its own address with proxy mode on, keeps attachments on a volume, creates the database for you and updates the image within Odoo 20 on each deploy.",
    },
    {
      q: "Who can open my Odoo?",
      a: "Anyone with the address reaches Odoo's own sign-in page. Odoo keeps its own users and passwords, so there's no Ployz login in front of it, which also keeps your website, shop and customer portal public. The database manager (`/web/database/manager`) is switched off, so nobody can create, copy or drop databases from the browser.",
    },
    {
      q: "I forgot the admin password. How do I get back in?",
      a: "The password you chose at install is only used once, to create the admin account, so changing the install field later does nothing. If you changed the password in Odoo, sign in with the new one. **Reset Password** on the sign-in page only works once Odoo can send email, so set up email (below) while you can still sign in.",
    },
    {
      q: "Where does Odoo keep my data?",
      a: "Records, settings and users live in the PostgreSQL service. Attachments, images and generated assets live in Odoo's filestore on the `odoo-data` volume. Back up both: a database without its filestore loses every attachment.",
    },
    {
      q: "Why don't emails go out?",
      a: "The template doesn't set up email. In Odoo, open **Settings** → **General Settings**, turn on **Use Custom Email Servers** and add your SMTP server, then set **Alias Domain** to your domain. Until then, outgoing emails, invitations and password resets fail to send.",
    },
    {
      q: "Can I add custom or community modules?",
      a: "Not from this template as it is: it runs the official image with its built-in apps. To add modules from the Odoo Apps store or OCA, build your own image on top of `odoo:20` with the modules in `/mnt/extra-addons`, then point the odoo service at it.",
    },
    {
      q: "Does it use Odoo's multi-process worker mode?",
      a: "No. Odoo runs in its default threaded mode on one port, which serves the web client, the live chat and notifications without a separate long-polling port. It suits a small team. For heavy traffic, move to a bigger server first.",
    },
  ],
  verified: "2026-12-10",
  license: "LGPL-3.0-only",
  pairsWith: [
    "postgres",
    "n8n",
    "metabase",
  ],
};

import { group, hex, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "postgres", user: "odoo" });

const initDatabase = [
  "set -e",
  "wait-for-psql.py --timeout=60",
  "exists=$(psql -d postgres -tAc \"select count(*) from pg_database where datname = '$PGDATABASE'\")",
  "if [ \"$exists\" = 1 ]; then echo \"Odoo database $PGDATABASE is ready\"; exit 0; fi",
  "odoo db init \"${PGDATABASE}_setup\" --force --username=\"$ODOO_ADMIN_EMAIL\" --password=\"$ODOO_ADMIN_PASSWORD\"",
  "exec odoo db rename \"${PGDATABASE}_setup\" \"$PGDATABASE\"",
].join("\n");

const writeConfig = [
  "printf '[options]\\naddons_path = /mnt/extra-addons\\ndata_dir = /var/lib/odoo\\nhttp_interface = 0.0.0.0\\nadmin_passwd = %s\\n' \"$ODOO_MASTER_PASSWORD\" > \"$ODOO_RC\"",
  "exec /entrypoint.sh odoo --proxy-mode --no-database-list",
].join(" && ");

const app = service("odoo", {
  image: "odoo:20",
  template: { id: "odoo", version: 1 },
  startCommand: ["sh", "-c", writeConfig],
  replaceEntrypoint: true,
  preDeployCommand: initDatabase,
  preDeployTimeout: 900,
  healthcheck: { path: "/web/health?db_server_status=1", timeoutSeconds: 300 },
  public: { port: 8069 },
  env: {
    PGHOST: db.env.PGHOST,
    PGPORT: db.env.PGPORT,
    PGUSER: db.env.PGUSER,
    PGPASSWORD: db.env.PGPASSWORD,
    PGDATABASE: "odoo",
    ODOO_MASTER_PASSWORD: hex(16),
    ODOO_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ODOO_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "odoo",
  version: 1,
  requires: [],
  appVersion: "20",
  name: "Odoo",
  description: "Self-hosted Odoo Community, the open-source ERP and CRM with Sales, Invoicing, Inventory and Website apps, on PostgreSQL.",
  category: "business",
  icon: "odoo",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "Your sign-in for Odoo's admin account. Put your own email here; it also becomes the account's email address.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "The password for that account. Only used to create it; change it later in Odoo.",
    }),
  ],
  services: [app, db.service],
  volumes: [volume("odoo-data", [{ service: "odoo", path: "/var/lib/odoo" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("Odoo", ["odoo", "postgres"])],
});
