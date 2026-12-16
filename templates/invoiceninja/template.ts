import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["invoice-ninja", "invoicing", "billing", "accounting", "quotes", "expenses", "quickbooks-alternative", "mysql", "redis"],
  website: "https://invoiceninja.com",
  repository: "https://github.com/invoiceninja/invoiceninja",
  docs: "https://invoiceninja.github.io/docs/self-host/",
  author: "getployz",
  primaryKeyword: "invoice ninja docker",
  secondaryKeywords: [
    "self host invoice ninja",
    "invoice ninja docker compose",
    "invoice ninja hosting",
    "deploy invoice ninja",
    "self-hosted invoicing",
    "quickbooks alternative self hosted",
  ],
  title: "Self-host Invoice Ninja with Docker, a QuickBooks alternative",
  summary: "Run Invoice Ninja on MySQL, Redis and S3 storage on a server you rent: invoices, quotes, expenses and online payments, with no per-user bill.",
  about:
    "Invoice Ninja is a self-hosted, source-available invoicing and billing app for freelancers and small businesses. You keep a list of clients and products, send invoices, quotes and credit notes as branded PDFs, take card and bank payments through Stripe, PayPal, GoCardless and about 40 other gateways, bill recurring invoices and subscriptions on a schedule, and track expenses, vendors, time and projects. Clients get their own portal to see and pay what they owe.\n\nIt suits a freelancer, agency or small business that wants QuickBooks or FreshBooks style invoicing without a monthly fee per user or handing its client list to a third party. This template runs Invoice Ninja v5 on MySQL, with Redis for its queue, cache and sessions, logos and documents in an S3 store, and a headless Chrome inside the app for PDFs. You choose the owner email and password when you install.",
  replaces: [
    {
      name: "QuickBooks Online Simple Start",
      url: "https://quickbooks.intuit.com/pricing/",
      price: "$38 a month",
    },
    {
      name: "FreshBooks Lite",
      url: "https://www.freshbooks.com/pricing",
      price: "$23 a month for 5 clients",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Invoice Ninja, its queue workers, MySQL and Redis use about 1.5 GB together.",
  },
  firstSteps: [
    "Open your Invoice Ninja address, shown on the invoiceninja service in the dashboard, once the deploy finishes. The first start sets up the database and takes a minute or two.",
    "Sign in with the owner email and password you chose at install. Invoice Ninja asks for your company name and currency on the first sign-in.",
    "Open **Settings** → **Company Details** to add your address on the **Address** tab and upload your logo on the **Logo** tab, so both show on every invoice.",
    "Choose **Clients** → **New Client**, enter a name and a contact email, and choose **Save**.",
    "Choose **Invoices** → **New Invoice**, pick the client, choose **Add Item**, enter the item, cost and quantity, and choose **Save**. Open the arrow next to **Save** and choose **View PDF** to see the invoice, or **Download** to save it as a PDF.",
  ],
  faqs: [
    {
      q: "Is self-hosted Invoice Ninja free?",
      a: "Yes, for your own business. Invoice Ninja's source is under the Elastic License 2.0, with no limit on clients, invoices or users. You pay your hosting provider for the server. A $40 a year white-label license from Invoice Ninja removes the \"Created by Invoice Ninja\" footer from invoices and the client portal; everything else works without it.",
    },
    {
      q: "Who can open my Invoice Ninja?",
      a: "Only people with an Invoice Ninja account. Anyone with the address sees the sign-in page, and the owner adds everyone else under **Settings** → **User Management**. Your clients use the client portal links in the invoices you send them, which open only their own invoices and quotes. Invoice Ninja keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email: `MAIL_MAILER` is `array`, which drops every message, so invoices aren't emailed and **Forgot your password?** sends nothing. Use **Download** or the client portal link to share invoices until mail works. To send mail, set `MAIL_MAILER` to `smtp` on the app service and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable), `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME`, then deploy. Invoice Ninja can also send through Gmail or Microsoft 365 per user, from **Settings** → **Email Settings**.",
    },
    {
      q: "Where does Invoice Ninja keep my data?",
      a: "Clients, invoices, payments and settings are in the mysql service. Logos and uploaded documents go to the S3 store in the template, so the app service keeps nothing of its own on disk. The template generates `APP_KEY`, which encrypts saved gateway keys and passwords; keep it, or saved secrets stop working.",
    },
    {
      q: "Who can see my logo and uploaded documents?",
      a: "The invoiceninja service serves the S3 store's files under `/storage/` without a sign-in, as Invoice Ninja's own Docker setup does, because invoices and the client portal load your logo from there. Each file sits under your company's random 32-character key and a random 40-character name, and the folder can't be listed. Documents you attach to clients and invoices also download through Invoice Ninja's own signed-in links.",
    },
    {
      q: "How do I take payments online?",
      a: "Open **Settings** → **Payment Settings** → **Add Gateway**, pick Stripe, PayPal, GoCardless or another gateway, and paste its API keys. Clients then see a **Pay Now** button on each invoice in the client portal. Invoice Ninja stores the keys encrypted with `APP_KEY`.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the invoiceninja service in the dashboard and point its DNS at your server. `APP_URL` follows the first domain on the invoiceninja service, so client portal links and logo URLs move with it when you deploy. Invoices you already sent keep their old links, so add the domain before you send many.",
    },
    {
      q: "How do I update Invoice Ninja?",
      a: "The template follows Invoice Ninja 5.14, so each deploy picks up its latest 5.14.x release, and the app runs its own database migrations on start. Move to a newer 5.x line when this template does.",
    },
    {
      q: "How do I back up Invoice Ninja?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes of the mysql and s3 services to it, hourly when they change: see [Back up volumes](/docs/services/backups). The mysql volume has your invoices and the s3 volume your logos and documents; restore both together. Invoice Ninja can also export clients, invoices and payments as CSV from **Settings** → **Import | Export**.",
    },
  ],
  license: "Elastic-2.0",
  licenseNote: "The Elastic License 2.0 is source-available, not OSI open source: you may run it for your own business, but not sell it to others as a hosted service.",
  verified: "2026-12-16",
  pairsWith: ["n8n", "nextcloud", "uptime-kuma"],
};

import { config, group, input, inputRef, mysql, redis, ref, seaweedfs, secret, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const bucket = "invoiceninja";

const db = mysql("mysql", { database: "ninja" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: bucket, publicRead: [`${bucket}/*`] });

const fpmHealth = `REMOTE_ADDR=127.0.0.1 REQUEST_URI=/health REQUEST_METHOD=GET SCRIPT_FILENAME=/var/www/html/public/index.php cgi-fcgi -bind -connect 127.0.0.1:9000 | grep -q '"status":"ok"'`;

const app = service("app", {
  image: "invoiceninja/invoiceninja-debian:5.14",
  healthcheck: { command: fpmHealth, timeoutSeconds: 300 },
  env: {
    APP_URL: `https://${ref("invoiceninja", "PLOYZ_PUBLIC_DOMAIN")}`,
    APP_KEY: secret(32, "a-zA-Z0-9"),
    APP_ENV: "production",
    APP_DEBUG: "false",
    REQUIRE_HTTPS: "false",
    TRUSTED_PROXIES: "*",
    IS_DOCKER: "true",
    PDF_GENERATOR: "snappdf",
    SCOUT_DRIVER: "null",
    DB_CONNECTION: "mysql",
    DB_HOST: db.env.MYSQLHOST,
    DB_PORT: db.env.MYSQLPORT,
    DB_DATABASE: db.env.MYSQLDATABASE,
    DB_USERNAME: db.env.MYSQLUSER,
    DB_PASSWORD: db.env.MYSQLPASSWORD,
    CACHE_DRIVER: "redis",
    SESSION_DRIVER: "redis",
    QUEUE_CONNECTION: "redis",
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    FILESYSTEM_DISK: "s3",
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    AWS_DEFAULT_REGION: s3.env.S3_REGION,
    AWS_BUCKET: bucket,
    AWS_ENDPOINT: s3.env.S3_ENDPOINT,
    AWS_USE_PATH_STYLE_ENDPOINT: "true",
    AWS_URL: `https://${ref("invoiceninja", "PLOYZ_PUBLIC_DOMAIN")}/storage`,
    MAIL_MAILER: "array",
    IN_USER_EMAIL: inputRef("OWNER_EMAIL"),
    IN_PASSWORD: inputRef("OWNER_PASSWORD"),
  },
});

const site = `server {
    listen 8080 default_server;
    server_name _;
    root /var/www/html/public;
    index index.php;
    charset utf-8;
    client_max_body_size 64m;
    resolver \${NGINX_LOCAL_RESOLVERS} valid=10s;
    set $app \${APP_HOST}:9000;
    set $s3 \${S3_HOST}:8333;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ^~ /storage/ {
        limit_except GET HEAD { deny all; }
        rewrite ^/storage/(.*)$ /\${S3_BUCKET}/$1 break;
        proxy_pass http://$s3;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt { access_log off; log_not_found off; }
    error_page 404 /index.php;

    location ~ \\.php$ {
        fastcgi_pass $app;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_param HTTPS on;
        fastcgi_read_timeout 300;
    }

    location ~ /\\.(?!well-known).* { deny all; }
}
`;

const web = service("invoiceninja", {
  image: "nginx:1.30-alpine",
  template: { id: "invoiceninja", version },
  healthcheck: { path: "/health", timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    PORT: "8080",
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS: "1",
    APP_HOST: ref("app", "PLOYZ_PRIVATE_DOMAIN"),
    S3_HOST: ref("s3", "PLOYZ_PRIVATE_DOMAIN"),
    S3_BUCKET: bucket,
  },
});

const nginx = config("nginx", [{ name: "default.conf.template", content: site }], [{ service: "invoiceninja", path: "/etc/nginx/templates" }]);

const publicFiles = volume(
  "public",
  [
    { service: "app", path: "/var/www/html/public" },
    { service: "invoiceninja", path: "/var/www/html/public" },
  ],
  { sizeGb: 1, sharedWrites: true },
);

export default template({
  id: "invoiceninja",
  version,
  requires: [],
  appVersion: "5.14",
  name: "Invoice Ninja",
  description: "Invoices, quotes, expenses and online payments for freelancers and small businesses, a QuickBooks alternative, on MySQL.",
  category: "business",
  icon: "invoiceninja",
  inputs: [
    input.string("OWNER_EMAIL", {
      label: "Owner email",
      hint: "You sign in to Invoice Ninja with this email. Put your own, not admin@example.com.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("OWNER_PASSWORD", {
      label: "Owner password",
      hint: "At least 8 characters. Only used to create the owner account; change it later in Invoice Ninja.",
    }),
  ],
  services: [web, app, db.service, cache.service, s3.service],
  volumes: [publicFiles, ...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [nginx, ...s3.configs],
  groups: [group("Invoice Ninja", ["invoiceninja", "app", "mysql", "redis", "s3"])],
});
