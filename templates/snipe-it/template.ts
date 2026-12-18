import { group, input, inputRef, mariadb, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = mariadb("mariadb", { database: "snipeit" });

/**
 * The image migrates the database on every start, then runs Apache and Laravel's scheduler. Uploads, the API's OAuth
 * keys that the setup wizard makes, and Snipe-IT's own backups live on the volume; sessions are in the database, so a
 * redeploy keeps people signed in. The image's built-in .env fills every unset mail setting with a `${MAIL_ENV_…}`
 * placeholder that Snipe-IT reads as text for the sender and reply-to, so the template sets those: a sender of
 * `${MAIL_ENV_FROM_ADDR}` refuses every email. Snipe-IT trusts no forwarded header unless `APP_TRUSTED_HEADERS` names it.
 */
const app = service("snipe-it", {
  image: "snipe/snipe-it:v8-latest",
  template: { id: "snipe-it", version },
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    APP_ENV: "production",
    APP_DEBUG: "false",
    APP_KEY: secret(32, "a-zA-Z0-9"),
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APP_TIMEZONE: inputRef("TZ"),
    APP_TRUSTED_PROXIES: "10.210.0.0/16,fdcd::/16",
    APP_TRUSTED_HEADERS: "HEADER_X_FORWARDED_FOR,HEADER_X_FORWARDED_PROTO",
    SECURE_COOKIES: "true",
    SESSION_DRIVER: "database",
    DB_CONNECTION: "mariadb",
    DB_HOST: db.env.MYSQLHOST,
    DB_PORT: db.env.MYSQLPORT,
    DB_DATABASE: db.env.MYSQLDATABASE,
    DB_USERNAME: db.env.MYSQLUSER,
    DB_PASSWORD: db.env.MYSQLPASSWORD,
    MAIL_MAILER: "array",
    MAIL_FROM_ADDR: "",
    MAIL_FROM_NAME: "Snipe-IT",
    MAIL_REPLYTO_ADDR: "${{ MAIL_FROM_ADDR }}",
    MAIL_REPLYTO_NAME: "Snipe-IT",
    LOG_CHANNEL: "stderr",
  },
});

export default template({
  id: "snipe-it",
  version,
  requires: ["healthcheck_port"],
  appVersion: "8",
  name: "Snipe-IT",
  description: "IT asset management for hardware, software licenses, accessories and consumables, with check-out to people and audits, on MariaDB.",
  category: "business",
  icon: "snipe-it",
  inputs: [
    input.string("TZ", {
      label: "Time zone",
      hint: "The time zone Snipe-IT shows dates in and runs its scheduled reports and alerts by. A time zone name such as Europe/Berlin or America/New_York: letters, digits, slashes, underscores, plus and minus signs.",
      required: true,
      default: "UTC",
      pattern: "[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)*",
    }),
  ],
  services: [app, db.service],
  volumes: [volume("snipe-it-data", [{ service: "snipe-it", path: "/var/lib/snipeit" }], { sizeGb: 5 }), ...db.volumes],
  groups: [group("Snipe-IT", ["snipe-it", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["snipe-it", "asset management", "it asset management", "inventory", "license management", "hardware tracking", "mariadb"],
  website: "https://snipeitapp.com",
  repository: "https://github.com/grokability/snipe-it",
  docs: "https://snipe-it.readme.io/docs",
  author: "getployz",
  primaryKeyword: "snipe-it docker",
  secondaryKeywords: [
    "self host snipe-it",
    "snipe-it self hosted",
    "open source it asset management",
    "self hosted asset tracking",
    "software license management",
    "it inventory software",
  ],
  title: "Self-host Snipe-IT, open-source IT asset management",
  summary: "Run Snipe-IT on MariaDB on your own server: track laptops, phones, licenses and accessories, who has each one, and every check-out, audit and repair.",
  about:
    "Snipe-IT is open-source IT asset management. You record your hardware as assets with a tag, model, serial number, purchase date and warranty, then check each one out to a person, a location or another asset and back in again, so you always know who has which laptop. Software licenses track their seats, accessories and consumables track stock, and components such as RAM or drives attach to the machines they're in. Every change lands in the asset's history, audits remind you when each asset is due to be checked, and reports show depreciation, expiring warranties and licenses, and what each person holds. People can accept or decline what's checked out to them by email, request assets, and sign in with LDAP, Active Directory or SAML.\n\nIt suits IT teams, schools and offices that outgrew a spreadsheet. This template runs Snipe-IT's official image on MariaDB, with uploads, API keys and Snipe-IT's own backups on a small volume. You create the first admin in Snipe-IT's setup screen.",
  replaces: [
    { name: "Snipe-IT Basic Hosting", url: "https://snipeitapp.com/pricing", price: "$39.99 a month or $399.99 a year" },
    { name: "Snipe-IT Small Business Hosting", url: "https://snipeitapp.com/pricing", price: "$99.99 a month or $999.99 a year" },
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
    "Open your Snipe-IT address, shown on the snipe-it service in the Ployz dashboard, once the deploy finishes. Snipe-IT opens on its **Pre-Flight** setup; every line of the **Configuration Check** should be green.",
    "Choose **Next: Create database tables**, then **Next: Create an Admin User**. Enter your site name, your name, email, username and a password, turn on auto-incrementing asset tags if you want them, and choose **Next: Save User and Finish**. You land on the dashboard as the super admin.",
    "Open **Admin Settings** (the gear at the top right) → **Categories** → **Create New**, and add a category such as `Laptops` with **Asset** as its type.",
    "Choose **Create New** → **Asset**. Next to **Model**, choose **+** and create a model in your category, pick **Ready to Deploy** as the status, and save.",
    "Open the asset, choose **Checkout** (the first button at the top right), pick a user and choose **Checkout**. The asset now shows who has it, and its **History** tab records the check-out.",
  ],
  faqs: [
    {
      q: "Is self-hosted Snipe-IT free?",
      a: "Yes. Snipe-IT is open source under the AGPL-3.0, with no limit on users or assets. You pay your hosting provider for the server. Grokability, which makes Snipe-IT, sells hosting and support plans if you'd rather not run it yourself.",
    },
    {
      q: "What is the default Snipe-IT login?",
      a: "There isn't one. A new Snipe-IT opens on its **Pre-Flight** setup, where you create the first admin with your own username and password. Do it right after the deploy finishes, because anyone who opens the address before you could. After that, nobody can sign up: you add people under **People**, and they sign in with what you give them, or through LDAP or SAML if you set that up under **Admin Settings**.",
    },
    {
      q: "Who can open my Snipe-IT?",
      a: "Anyone with the address sees the sign-in page, and only people with an account get in. Snipe-IT keeps its own accounts, and its API uses personal access tokens, so there's no Ployz login in front of it. Turn on two-factor authentication for everyone under **Admin Settings** → **Security**.",
    },
    {
      q: "Does Snipe-IT send email?",
      a: "Not with this template: `MAIL_MAILER` is `array`, which drops every message, so **Forgot your password?**, check-out acceptance emails and expiry alerts send nothing, and no reset link lands in the logs. To send mail, set `MAIL_MAILER` to `smtp` on the snipe-it service, set `MAIL_FROM_ADDR` to your sender address, and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME` and `MAIL_PASSWORD` (as a Sealed variable), then deploy. Replies go to the sender address too.",
    },
    {
      q: "Can I import my existing assets?",
      a: "Yes. Open **Import** (the upload icon in the menu on the left), upload a CSV of assets, accessories, consumables, components, licenses, locations or users, match its columns to Snipe-IT's fields, and import. Snipe-IT creates the categories, models, manufacturers and locations it names, so you don't have to set them up first.",
    },
    {
      q: "Can I print asset labels?",
      a: "Yes. Every asset gets a QR code or barcode from its tag, and **Admin Settings** → **Labels** picks the label size and what's on it. Select assets in the list and pick **Generate Labels** from the bulk actions to print a sheet. Scanning a QR code opens the asset's page.",
    },
    {
      q: "Where is my data stored?",
      a: "Assets, people, licenses, settings and history are in MariaDB on the `snipe-it-mariadb-data` volume. Uploaded images and files, the keys that sign API tokens, and Snipe-IT's own backups from **Admin Settings** → **Backups** are on the `snipe-it-data` volume, and sessions are in the database, so a redeploy keeps everyone signed in. Back up both volumes to your own S3 bucket under **Organization** → **Backups**: see [Back up volumes](/docs/services/backups).",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the snipe-it service in the dashboard and point its DNS at your server. `APP_URL` follows the first domain on the service, so the links in Snipe-IT's emails and QR codes move with it on the next deploy. Labels you printed before still point at the old address.",
    },
  ],
  pairsWith: ["zammad", "freescout", "bookstack", "authentik", "homebox"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 281,
    services: {
      "snipe-it": 188,
      mariadb: 93,
    },
    diskMb: 8,
  },
};
