import { group, input, inputRef, postgres, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["firefly-iii", "personal finance", "budgeting", "money manager", "expense tracker", "ynab-alternative", "postgres"],
  website: "https://www.firefly-iii.org",
  repository: "https://github.com/firefly-iii/firefly-iii",
  docs: "https://docs.firefly-iii.org",
  author: "getployz",
  primaryKeyword: "firefly iii docker",
  secondaryKeywords: [
    "self host firefly iii",
    "firefly iii docker compose",
    "firefly iii hosting",
    "self hosted personal finance",
    "open source budgeting app",
    "ynab alternative self hosted",
  ],
  title: "Self-host Firefly III with Docker, open-source personal finance",
  summary: "Run Firefly III on PostgreSQL on a server you rent: track accounts, spending, budgets, bills and savings goals, with your bank data on your own server.",
  about:
    "Firefly III is an open-source personal finance manager. You add your bank accounts, credit cards and cash, record what comes in and goes out, and Firefly III shows where your money went: spending by category, budget, tag and payee, balances over time, and reports by month or year. Budgets, bills and subscriptions, piggy banks for savings goals, recurring transactions and rules that sort new transactions for you are built in. It uses double-entry bookkeeping under the hood, so every amount moves from one account to another and balances always add up, without asking you to know accounting.\n\nIt suits anyone who wants to understand and plan their money without handing their bank history to a budgeting service. This template runs Firefly III's official image on PostgreSQL, keeps attachments on a small volume, and runs Firefly III's daily jobs (recurring transactions, auto-budgets and bill reminders) inside the app service, so there's no separate cron to set up. The first person to open it creates the owner account.",
  replaces: [
    {
      name: "YNAB",
      url: "https://www.ynab.com/pricing",
      price: "$14.99 a month or $109 a year",
    },
    {
      name: "Monarch Money",
      url: "https://www.monarchmoney.com/pricing",
      price: "$14.99 a month or $99.99 a year",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Firefly III and PostgreSQL together use about 300 MB of memory for one household.",
  },
  firstSteps: [
    "Open your Firefly III address, shown on the firefly-iii service in the dashboard, once the deploy finishes. The first start sets up the database, which takes under a minute.",
    "Firefly III opens on **Register a new account**. Enter your email and a password, twice, and choose **Register**. This first account is the owner, and registration closes behind it.",
    "On the **Getting started** form, enter your bank's name and your main account's current balance, pick the currency next to it and your language, and choose **Submit**. Firefly III also makes a savings account and a cash wallet for you. A short tour opens on each page the first time; close it or step through.",
    "On the home page, choose **Create** next to your bank account and then **Create new withdrawal**. Enter a description, type a shop as the destination, enter the amount and choose **Submit**. The home page now shows the money leaving your account.",
    "Under **Budgets**, choose **Create a budget**, name it, set **Auto-budget** to **Set a fixed amount every period** with an amount, and choose **Store new budget**. Open the withdrawal, choose **Actions** → **Edit**, pick the budget and choose **Submit**; **Budgets** now shows how much is left this month.",
  ],
  faqs: [
    {
      q: "Is self-hosted Firefly III free?",
      a: "Yes. Firefly III is open source under the AGPL-3.0, with no paid tier and no limit on accounts or transactions. You pay your hosting provider for the server.",
    },
    {
      q: "What is the default Firefly III login?",
      a: "There isn't one. On a new install Firefly III opens on its registration page, and the first account you register becomes the owner, the only one who sees **System settings** in the profile menu at the top right. Register right after the deploy finishes. Firefly III then closes registration (**Single user mode**, on by default), so nobody else can sign up. To add family members, invite them under **System settings** → **All users** → **Invite user**, or untick **Disable user registration** under **System settings** → **Firefly III configuration**.",
    },
    {
      q: "Who can open my Firefly III?",
      a: "Only people with a Firefly III account. Anyone with the address sees the sign-in page. Firefly III keeps its own accounts, and its API and the phone apps sign in with Firefly III's own tokens, so there's no Ployz login in front of it. Turn on two-factor authentication from the profile menu at the top right, under **Profile** → **Enable multi-factor authentication**.",
    },
    {
      q: "Can I import my bank transactions?",
      a: "Firefly III itself doesn't read CSV or bank files. Firefly III's separate Data Importer does: it reads CSV, CAMT.053 and bank connections such as GoCardless and SimpleFIN, and sends the transactions in through the API. Run it next to this template, point it at your Firefly III address, and give it a personal access token from the profile menu, under **Remote access and tokens** → **Personal Access Tokens**. Rules under **Automation** → **Rules** can then sort imported transactions into categories and budgets.",
    },
    {
      q: "Does Firefly III send email?",
      a: "Not with this template: `MAIL_MAILER` is `array`, which drops every message, so **Forgot your password?** sends nothing and no reset link lands in the logs. If you're the only user, nobody can reset a forgotten password for you, so keep it in a password manager. To send mail, set `MAIL_MAILER` to `smtp` on the firefly-iii service and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable), `MAIL_ENCRYPTION`, `MAIL_FROM` and `SITE_OWNER` (your own email), then deploy. Firefly III can also notify you through ntfy, Slack or Pushover, under **Notifications** in the profile menu.",
    },
    {
      q: "Do recurring transactions and bill reminders run on their own?",
      a: "Yes. The firefly-iii service runs Firefly III's daily jobs in the background five minutes after it starts and then every hour, and each job does its work once a day: it creates recurring transactions, fills auto-budgets, sends bill warnings and downloads exchange rates when you've turned that on. There's no cron job or token to set up.",
    },
    {
      q: "Where does Firefly III keep my data?",
      a: "Accounts, transactions, budgets, users, settings and sign-in sessions are in the postgres service, so a redeploy doesn't sign you out. Attachments you add to transactions are on the `firefly-iii-upload` volume. The template generates `APP_KEY`, which encrypts attachments, the API's signing keys and saved secrets; keep it, or attachments and API tokens stop working.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the firefly-iii service in the dashboard and point its DNS at your server. `APP_URL` follows the first domain on the service, so links Firefly III makes move with it on the next deploy.",
    },
    {
      q: "How do I back up Firefly III?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `firefly-iii-postgres-data` and `firefly-iii-upload` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together. Firefly III can also export every transaction as CSV under **Export data** in the menu.",
    },
  ],
  pairsWith: ["actual", "ghostfolio", "sure", "paperless-ngx", "invoiceninja", "wallos"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-18",
};

const version = 1;

const db = postgres("postgres", { database: "firefly" });

/**
 * Firefly III's daily jobs (recurring transactions, auto-budgets, bill warnings) run from `firefly-iii:cron`. Each job
 * remembers when it last ran and does its work once a day, so a loop that runs it five minutes after each start and then
 * hourly catches up soon after a restart. s6's
 * `/init` must be PID 1, so the loop starts first and the image's entrypoint replaces the shell.
 */
const start = "(sleep 300; while true; do php /var/www/html/artisan firefly-iii:cron; sleep 3600; done) & exec docker-php-serversideup-entrypoint /init";

const app = service("firefly-iii", {
  image: "fireflyiii/core:version-6",
  template: { id: "firefly-iii", version },
  startCommand: ["sh", "-c", start],
  replaceEntrypoint: true,
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    APP_KEY: secret(32, "a-zA-Z0-9"),
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TRUSTED_PROXIES: "10.210.0.0/16,fdcd::/16",
    COOKIE_SECURE: "true",
    SESSION_DRIVER: "database",
    TZ: inputRef("TZ"),
    DB_CONNECTION: "pgsql",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_DATABASE: db.env.PGDATABASE,
    DB_USERNAME: db.env.PGUSER,
    DB_PASSWORD: db.env.PGPASSWORD,
    LOG_CHANNEL: "stdout",
    APP_LOG_LEVEL: "notice",
    AUDIT_LOG_LEVEL: "emergency",
    MAIL_MAILER: "array",
  },
});

export default template({
  id: "firefly-iii",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6",
  name: "Firefly III",
  description: "A personal finance manager for your accounts, spending, budgets, bills and savings goals, on PostgreSQL.",
  category: "productivity",
  icon: "firefly-iii",
  inputs: [
    input.string("TZ", {
      label: "Time zone",
      hint: "Decides when each day starts for recurring transactions and reports. A time zone name such as Europe/Berlin or America/New_York: letters, digits, slashes, underscores, plus and minus signs.",
      required: true,
      default: "UTC",
      pattern: "[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)*",
    }),
  ],
  services: [app, db.service],
  volumes: [volume("firefly-iii-upload", [{ service: "firefly-iii", path: "/var/www/html/storage/upload" }], { sizeGb: 2 }), ...db.volumes],
  groups: [group("Firefly III", ["firefly-iii", "postgres"])],
});
