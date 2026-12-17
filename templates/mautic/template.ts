import { config, group, input, inputRef, mysql, ref, service, template, volume } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const image = "mautic/mautic:7-apache";

const db = mysql("mysql", { database: "mautic" });

const shared: Record<string, EnvInput> = {
  MAUTIC_DB_HOST: db.env.MYSQLHOST,
  MAUTIC_DB_PORT: db.env.MYSQLPORT,
  MAUTIC_DB_DATABASE: db.env.MYSQLDATABASE,
  MAUTIC_DB_USER: db.env.MYSQLUSER,
  MAUTIC_DB_PASSWORD: db.env.MYSQLPASSWORD,
  MAUTIC_SITE_URL: `https://${ref("mautic", "PLOYZ_PUBLIC_DOMAIN")}`,
  MAUTIC_CONFIG_PARAMETERS: '{"site_url":"${{ MAUTIC_SITE_URL }}"}',
  MAUTIC_MESSENGER_DSN_EMAIL: "doctrine://default?queue_name=email",
  MAUTIC_MESSENGER_DSN_HIT: "doctrine://default?queue_name=hit",
  MAUTIC_MESSENGER_DSN_FAILED: "doctrine://default?queue_name=failed",
};

const setup = [
  "set -e",
  "cd /var/www/html",
  "chown www-data:www-data config docroot/media/files docroot/media/images",
  "[ -f config/local.php ] || install -o www-data -g www-data -m 644 /templates/local.php config/local.php",
  `if php -r 'include "config/local.php"; exit(empty($parameters["site_url"]) ? 1 : 0);'; then su -s /bin/sh www-data -c 'php bin/console doctrine:migrations:migrate --no-interaction'; else su -s /bin/sh www-data -c 'php bin/console mautic:install --force --no-interaction --admin_username=admin --admin_firstname=Mautic --admin_lastname=Admin --admin_email="$INSTALL_ADMIN_EMAIL" --admin_password="$INSTALL_ADMIN_PASSWORD" "$MAUTIC_SITE_URL"'; fi`,
].join("; ");

const web = service("mautic", {
  image,
  template: { id: "mautic", version },
  preDeployCommand: setup,
  preDeployTimeout: 900,
  healthcheck: { path: "/s/login", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    ...shared,
    DOCKER_MAUTIC_ROLE: "mautic_web",
    INSTALL_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    INSTALL_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const cron = service("cron", {
  image,
  healthcheck: { command: ["pgrep", "-x", "cron"], timeoutSeconds: 300 },
  after: ["mautic"],
  env: { ...shared, DOCKER_MAUTIC_ROLE: "mautic_cron" },
});

const consumer = (queue: string, workers: string) => `[program:messenger-consume-${queue}]
command=php /var/www/html/bin/console messenger:consume ${queue} --time-limit=60
user=www-data
numprocs=%(ENV_DOCKER_MAUTIC_WORKERS_CONSUME_${workers})s
startsecs=0
autostart=true
autorestart=true
startretries=10
process_name=%(program_name)s_%(process_num)02d
stdout_logfile=/dev/fd/1
stdout_logfile_maxbytes=0
redirect_stderr=true
`;

const supervisord = [
  "[supervisord]\nnodaemon=true\nlogfile=/dev/null\nlogfile_maxbytes=0\nuser=root\n",
  consumer("email", "EMAIL"),
  consumer("hit", "HIT"),
  consumer("failed", "FAILED"),
].join("\n");

const worker = service("worker", {
  image,
  healthcheck: { command: ["pgrep", "-f", "messenger:consume email"], timeoutSeconds: 300 },
  after: ["mautic"],
  env: { ...shared, DOCKER_MAUTIC_ROLE: "mautic_worker" },
});

const configPath = "/var/www/html/config";
const filesPath = "/var/www/html/docroot/media/files";

export default template({
  id: "mautic",
  version,
  requires: ["healthcheck_port"],
  appVersion: "7",
  name: "Mautic",
  description: "Open-source marketing automation: contacts, segments, emails, landing pages, forms and campaigns, on MySQL.",
  category: "marketing",
  icon: "mautic",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Mautic with this email. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters, any letters, numbers or symbols. Only used to create the admin account; change it later in Mautic.",
      minLength: 8,
    }),
  ],
  services: [web, cron, worker, db.service],
  volumes: [
    volume("config", [{ service: "mautic", path: configPath }, { service: "cron", path: configPath }, { service: "worker", path: configPath }], {
      sizeGb: 1,
      sharedWrites: true,
    }),
    volume("files", [{ service: "mautic", path: filesPath }, { service: "worker", path: filesPath }], { sizeGb: 5, sharedWrites: true }),
    volume("images", [{ service: "mautic", path: "/var/www/html/docroot/media/images" }], { sizeGb: 5 }),
    ...db.volumes,
  ],
  configs: [config("supervisor", [{ name: "supervisord.conf", content: supervisord }], [{ service: "worker", path: "/etc/supervisor/conf.d" }])],
  groups: [group("Mautic", ["mautic", "cron", "worker", "mysql"])],
});

export const meta: TemplateMeta = {
  tags: ["mautic", "marketing automation", "email marketing", "campaigns", "landing pages", "forms", "lead scoring", "hubspot alternative", "mysql"],
  website: "https://mautic.org",
  repository: "https://github.com/mautic/mautic",
  docs: "https://docs.mautic.org",
  author: "getployz",
  primaryKeyword: "mautic self hosted",
  secondaryKeywords: [
    "mautic docker",
    "self host mautic",
    "mautic hosting",
    "open source marketing automation",
    "hubspot alternative",
    "activecampaign alternative",
  ],
  title: "Self-host Mautic, the open-source marketing automation platform",
  summary: "Run Mautic on MySQL on a server you rent: contacts, segments, email campaigns, landing pages and forms, with no per-contact bill.",
  about:
    "Mautic is an open-source marketing automation platform. It keeps your contacts and companies, tracks what they do on your website and in your emails, and sorts them into segments by fields, behaviour or points. You build emails, landing pages and forms with a drag-and-drop builder, and campaigns that send the right email or change a contact's points or stage as people open, click, submit forms or visit pages.\n\nIt suits a business that wants HubSpot, ActiveCampaign or Marketo style automation without paying per contact. This template runs Mautic 7 on MySQL as three services from Mautic's official image: the web app, a cron service that updates segments and runs campaigns on schedule, and a worker that sends queued emails and records page hits. It creates your admin account on the first deploy, from the email and password you choose at install.",
  replaces: [
    {
      name: "HubSpot Marketing Hub Professional",
      url: "https://www.hubspot.com/pricing/marketing",
      price: "$800 a month billed yearly, with 3 seats and 2,000 marketing contacts",
    },
    {
      name: "ActiveCampaign Plus",
      url: "https://www.activecampaign.com/pricing",
      price: "$49 a month for 1,000 contacts, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Mautic's three services and MySQL use about 1 GB of memory together.",
  },
  firstSteps: [
    "Open your Mautic address, shown on the mautic service in the dashboard, once the deploy finishes. The first deploy creates Mautic's database and your admin account before Mautic starts, which takes a minute or two.",
    "Sign in with the admin email and password you chose at install; the admin's username, `admin`, works too. Open the account menu at the top right, choose **Account** and set your own name.",
    "Open the cog at the top right and choose **Configuration** → **Email Settings**. Set **Name to send mail as** and an **E-mail address to send mail from** that your mail provider accepts, and under **Email DSN** enter its SMTP host, port, user and password. Choose **Save**, then **Send test email**.",
    "Choose **Contacts** → **New**, add yourself with your email address and choose **Save & Close**. Then choose **Segments** → **New**, name it, and on **Filters** choose **Email**, **ends with** and your email's domain, such as `@example.com`, then **Save & Close**. The cron service adds matching contacts within 15 minutes.",
    "Choose **Channels** → **Emails** → **New** → **Segment email**, pick a theme, enter a subject and an internal name, choose your segment under **Contact segment**, and **Save & Close**. Choose **Send**, then **Send** again to queue it; the worker sends it within a minute.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mautic free?",
      a: "Yes. Mautic is open source under the GPL 3.0 license, with no limit on contacts, emails or users. You pay your hosting provider for the server and your mail provider for sending.",
    },
    {
      q: "Who can open my Mautic?",
      a: "Anyone with the address reaches Mautic's own sign-in page, and only people with a Mautic account get past it. Add colleagues under the cog → **Users**. Mautic keeps its own accounts, so there's no Ployz login in front of it: its tracking script, landing pages, forms, unsubscribe links and API have to be reachable by your visitors and contacts.",
    },
    {
      q: "Why doesn't Mautic send email?",
      a: "The template doesn't set up email, so Mautic tries a mail server that doesn't exist and every send fails, including **Forgot your password?**. Mautic logs the failure in its own log file, not the reset link. Set your mail provider under the cog → **Configuration** → **Email Settings** before you send anything. Mautic saves it on the `mautic-config` volume, so it stays through deploys, and the worker picks it up within a minute.",
    },
    {
      q: "What do the cron and worker services do?",
      a: "The cron service runs Mautic's scheduled jobs: it updates segments every 15 minutes, then adds contacts to campaigns and runs their due actions. The worker sends queued emails and records page and email hits from the queue in MySQL, so the web app answers visitors quickly. Both use Mautic's official image in their own role, as Mautic's own Docker examples do.",
    },
    {
      q: "Where does Mautic keep my data?",
      a: "Contacts, campaigns, emails, pages, forms and the email queue are in the mysql service. Mautic's settings file, which the **Configuration** page writes, is on the `mautic-config` volume, which all three Mautic services share. Files you upload as assets are on `mautic-files`, and images you upload in the builders are on `mautic-images`.",
    },
    {
      q: "How do I track visitors on my website?",
      a: "Open the cog → **Configuration** → **Tracking Settings** and copy the tracking script, then paste it before `</body>` on your website. Each page view lands on the contact's timeline, and anonymous visitors become known contacts when they fill in a Mautic form or click a Mautic email.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the mautic service in the dashboard and point its DNS at your server. Mautic's site URL follows the first domain on the mautic service when you deploy, so new tracking scripts, email links and landing pages use it. Emails you already sent keep their old links, so add the domain before you send campaigns.",
    },
    {
      q: "How do I back up Mautic?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the template's volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). The mysql volume has your contacts and campaigns, and the three Mautic volumes hold its settings and uploads; restore them together.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
  pairsWith: ["n8n", "listmonk", "formbricks"],
};
