import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["erpnext", "frappe", "erp", "accounting", "inventory", "crm", "invoicing", "business", "mariadb", "redis"],
  website: "https://frappe.io/erpnext",
  repository: "https://github.com/frappe/erpnext",
  docs: "https://docs.frappe.io/erpnext/user/manual/en/introduction",
  author: "getployz",
  primaryKeyword: "erpnext self hosted",
  secondaryKeywords: [
    "erpnext docker",
    "erpnext docker compose",
    "self host erpnext",
    "frappe docker",
    "open source erp",
    "erpnext hosting",
  ],
  title: "Self-host ERPNext, the open-source ERP, on your own server",
  summary: "Run ERPNext on MariaDB and Redis on a server you rent: accounting, invoicing, stock, buying, selling, CRM and HR in one open-source ERP, with no per-user price.",
  about: "ERPNext is an open-source ERP built on the Frappe framework. It covers accounting, invoicing, sales and purchase orders, stock and warehouses, manufacturing, projects, a CRM and a helpdesk in one app with one database, and every record has a REST API.\n\nIt suits a small or growing business that wants one system for its books and operations instead of a stack of subscriptions. This template runs ERPNext the way Frappe's own Docker setup does: the Python backend, an nginx front, the realtime service, a background worker and the scheduler, on MariaDB and two Redis services. The first deploy creates your site and its Administrator account from the password you pick at install, so the address opens on ERPNext's sign-in page and then its setup wizard.",
  replaces: [
    {
      name: "ERPNext on the New Frappe Cloud (Standard)",
      url: "https://frappe.io/erpnext/pricing",
      price: "$50 a month for 1 vCPU, 4 GB memory and 50 GB disk",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your ERPNext address, shown on the erpnext service in the Ployz dashboard, once the deploy finishes. The first deploy creates the site and installs ERPNext, which takes a few minutes.",
    "Sign in as **Administrator** with the admin password you chose at install.",
    "ERPNext opens its setup wizard. Pick your country, which fills in the time zone and currency, then create your own account with your name, email and a password; that's your sign-in from now on. Answer a few questions about your work, enter your company name and choose **Complete Setup**. ERPNext creates your company, its chart of accounts and fiscal year.",
    "Create your first customer: search for **Customer** in the awesome bar, choose **+ Add Customer**, enter a name and save.",
    "Bill them: open **Sales Invoice** → **+ Add Sales Invoice**, pick the customer, add an item row with a quantity and rate, save and choose **Submit**. The invoice posts to your ledger; choose **Print**, then **PDF** to download it.",
  ],
  faqs: [
    {
      q: "Who can open my ERPNext?",
      a: "Anyone with the address reaches ERPNext's sign-in page. ERPNext keeps its own users and roles, so there's no Ployz login in front of it, which also keeps your website, web forms, customer portal and the REST API reachable with their own credentials. Sign-up from the website is off until you turn it on under **Website Settings**. Add your team under **User** and give each the roles they need.",
    },
    {
      q: "What's the Administrator password, and how do I change it?",
      a: "It's the admin password you chose at install. The first deploy uses it once, to create the site, so changing the install field later does nothing. The setup wizard also creates your own account, with full rights, and signs you in with it; use that day to day. Change the Administrator password in ERPNext under **User** → **Administrator** → **Change Password**.",
    },
    {
      q: "Does ERPNext need more than 4 GB of memory?",
      a: "No. On a 4 GB Server the eight services used about 600 MB at rest, and the whole Server peaked at about 2 GB while the first deploy created the site. Give it 8 GB if many people work in it at once, you run large imports or reports, or you add worker replicas.",
    },
    {
      q: "Where does ERPNext keep my data?",
      a: "Every record lives in the MariaDB service. Uploaded files, attachments and the site's configuration, including its encryption key, live on the `sites` volume that the ERPNext services share. Redis holds the cache and the job queue. Back up both MariaDB and the `sites` volume: a database restored without its site's encryption key can't read stored passwords.",
    },
    {
      q: "Why don't emails go out?",
      a: "The template doesn't set up email, and ERPNext keeps unsent mail in its **Email Queue** instead of logging it. Add your mail server under **Email Account** with **Enable Outgoing** and **Default Outgoing** checked, and queued emails, invitations and password-reset links start going out.",
    },
    {
      q: "Which PDF renderer does it use?",
      a: "PlutoPrint, which the first deploy sets under **Print Settings** → **PDF Generator**. Frappe's default, Chrome, can't start in the official image because the image lacks Chromium's system libraries, so its PDFs fail. Leave the setting on PlutoPrint unless you build your own image with those libraries.",
    },
    {
      q: "How do updates work?",
      a: "The services run Frappe's `frappe/erpnext:v16` image, so each deploy picks up the newest ERPNext 16 release. Before the new version starts, the deploy runs `bench migrate` on your site. Moving to ERPNext 17 is a deliberate change of the image on every ERPNext service, after a backup.",
    },
    {
      q: "Can I install other Frappe apps, such as HRMS or Helpdesk?",
      a: "Not from this template as it is: Frappe apps are built into the image, and the official image holds Frappe and ERPNext only. Build your own image with Frappe's `apps.json` method, point every ERPNext service at it, and install the app on the site.",
    },
    {
      q: "Is self-hosted ERPNext free?",
      a: "Yes. ERPNext and Frappe are open source under the GNU GPL v3, with no limit on users, companies or records. You pay only for the server.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["n8n", "metabase", "paperless-ngx"],
};

import { group, input, inputRef, mariadb, redis, service, template, volume } from "../../src/helpers.ts";

const version = 2;
const image = "frappe/erpnext:v16";
const site = "erp";
const bench = "/home/frappe/frappe-bench";

// ERPNext 16 runs on MariaDB 11.8, the line Frappe's own compose files use, and needs its snapshot isolation off.
const db = mariadb("mariadb", {
  version: "11.8",
  sizeGb: 10,
  settings: {
    "character-set-server": "utf8mb4",
    "collation-server": "utf8mb4_unicode_ci",
    "character-set-client-handshake": "0",
    "innodb-snapshot-isolation": "OFF",
  },
});
const cache = redis("redis-cache");
const queue = redis("redis-queue");

const createOrMigrate = [
  "set -e",
  "ls -1 apps > sites/apps.txt",
  'bench set-config -g db_host "$DB_HOST"',
  'bench set-config -gp db_port "$DB_PORT"',
  'bench set-config -g redis_cache "$REDIS_CACHE"',
  'bench set-config -g redis_queue "$REDIS_QUEUE"',
  'bench set-config -g redis_socketio "$REDIS_QUEUE"',
  "bench set-config -gp socketio_port 9000",
  'bench set-config -g webserver_host "$BACKEND_HOST"',
  "bench set-config -gp webserver_port 8000",
  'if [ -f "sites/$SITE_NAME/.ployz-installed" ]; then exec bench --site "$SITE_NAME" migrate; fi',
  'bench new-site "$SITE_NAME" --force --mariadb-user-host-login-scope=% --db-root-username "$DB_ROOT_USER" --db-root-password "$DB_ROOT_PASSWORD" --admin-password "$ADMIN_PASSWORD" --install-app erpnext --set-default',
  `bench --site "$SITE_NAME" execute frappe.db.set_single_value --args "['Print Settings', 'pdf_generator', 'PlutoPrint']"`,
  'touch "sites/$SITE_NAME/.ployz-installed"',
].join("\n");

const workerOnline = [
  "import socket, sys",
  "from frappe.utils.background_jobs import get_redis_conn",
  "from rq import Worker",
  "sys.exit(0 if any(w.hostname == socket.gethostname() for w in Worker.all(connection=get_redis_conn())) else 1)",
].join("\n");

const backend = service("backend", {
  image,
  preDeployCommand: ["bash", "-c", createOrMigrate],
  preDeployTimeout: 1800,
  healthcheck: {
    command: ["curl", "-fs", "-o", "/dev/null", "-H", `X-Frappe-Site-Name: ${site}`, "http://127.0.0.1:8000/api/method/ping"],
    timeoutSeconds: 300,
  },
  env: {
    SITE_NAME: site,
    BACKEND_HOST: "${{ PLOYZ_PRIVATE_DOMAIN }}",
    DB_HOST: db.env.MYSQLHOST,
    DB_PORT: db.env.MYSQLPORT,
    DB_ROOT_USER: db.env.MYSQLUSER,
    DB_ROOT_PASSWORD: db.env.MYSQLPASSWORD,
    REDIS_CACHE: cache.env.REDIS_URL,
    REDIS_QUEUE: queue.env.REDIS_URL,
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const websocket = service("websocket", {
  image,
  after: ["backend"],
  startCommand: ["node", `${bench}/apps/frappe/socketio.js`],
  healthcheck: { path: "/socket.io/?EIO=4&transport=polling", port: 9000, timeoutSeconds: 120 },
});

const worker = service("worker", {
  image,
  after: ["backend"],
  startCommand: ["bench", "worker", "--queue", "short,default,long"],
  healthcheck: { command: ["bash", "-c", `cd sites && exec ../env/bin/python -W ignore -c '${workerOnline}'`], timeoutSeconds: 120 },
});

const scheduler = service("scheduler", {
  image,
  after: ["backend"],
  startCommand: ["bench", "schedule"],
  healthcheck: { command: ["bench", "doctor"], timeoutSeconds: 120 },
});

// The image's nginx resolves the backend and websocket once at start; a redeploy gives them new addresses, so resolve them
// per request instead.
const startFrontend = [
  "set -e",
  'bench --site "$FRAPPE_SITE_NAME_HEADER" set-config host_name "$PUBLIC_URL"',
  "grep -q '^exec nginx' /usr/local/bin/nginx-entrypoint.sh",
  "sed '/^exec nginx/d' /usr/local/bin/nginx-entrypoint.sh > /tmp/nginx-config.sh",
  "bash /tmp/nginx-config.sh",
  "resolver=$(awk '/^nameserver/ { print $2; exit }' /etc/resolv.conf)",
  `sed -i -e '/^upstream /,/^}/d' -e "s|^server {|server {\\n\\tresolver $resolver valid=10s ipv6=off;\\n\\tset \\$backend_server $BACKEND;\\n\\tset \\$socketio_server $SOCKETIO;|" -e 's|http://backend-server;|http://$backend_server;|' -e 's|http://socketio-server;|http://$socketio_server;|' /etc/nginx/conf.d/frappe.conf`,
  "grep -q 'http://[$]backend_server;' /etc/nginx/conf.d/frappe.conf",
  "grep -q 'http://[$]socketio_server;' /etc/nginx/conf.d/frappe.conf",
  'exec nginx -g "daemon off; worker_shutdown_timeout ${NGINX_WORKER_SHUTDOWN_TIMEOUT:-8s};"',
].join("\n");

const frontend = service("erpnext", {
  image,
  template: { id: "erpnext", version },
  after: ["backend", "websocket"],
  startCommand: ["bash", "-c", startFrontend],
  stopSignal: "SIGQUIT",
  healthcheck: { path: "/api/method/ping", timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    BACKEND: "${{ backend.PLOYZ_PRIVATE_DOMAIN }}:8000",
    SOCKETIO: "${{ websocket.PLOYZ_PRIVATE_DOMAIN }}:9000",
    FRAPPE_SITE_NAME_HEADER: site,
    TRUST_UPSTREAM_FORWARDED_PROTO: "on",
    CLIENT_MAX_BODY_SIZE: "50m",
  },
});

const sites = volume(
  "sites",
  ["erpnext", "backend", "websocket", "worker", "scheduler"].map((service) => ({ service, path: `${bench}/sites` })),
  { sizeGb: 10, sharedWrites: true },
);

export default template({
  id: "erpnext",
  version,
  requires: ["healthcheck_port"],
  appVersion: "16",
  name: "ERPNext",
  description: "The open-source ERP for accounting, invoicing, stock, buying, selling and CRM, on the Frappe framework with MariaDB and Redis.",
  category: "business",
  icon: "erpnext",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "The password for ERPNext's Administrator account, at least 8 characters. Only used to create the site; change it later in ERPNext.",
      minLength: 8,
    }),
  ],
  services: [frontend, backend, websocket, worker, scheduler, db.service, cache.service, queue.service],
  volumes: [sites, ...db.volumes, ...cache.volumes, ...queue.volumes],
  groups: [group("ERPNext", ["erpnext", "backend", "websocket", "worker", "scheduler", "mariadb", "redis-cache", "redis-queue"])],
});
