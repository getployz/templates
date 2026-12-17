import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["budibase", "low-code", "internal-tools", "app-builder", "retool-alternative", "couchdb", "redis", "s3"],
  website: "https://budibase.com",
  repository: "https://github.com/Budibase/budibase",
  docs: "https://docs.budibase.com/docs/docker-compose",
  author: "getployz",
  primaryKeyword: "budibase self hosted",
  secondaryKeywords: [
    "self host budibase",
    "budibase docker",
    "budibase docker compose",
    "open source retool alternative",
    "self hosted internal tool builder",
  ],
  title: "Self-host Budibase, the open-source internal tool builder",
  summary: "Run Budibase on a server you rent: build forms, admin panels and approval apps on its built-in database or your PostgreSQL, with unlimited users.",
  about: "Budibase is a low-code builder for internal tools. You design screens from tables, forms and charts, bind them to data, and publish them as apps your team signs in to. Data can live in Budibase's built-in database or come from PostgreSQL, MySQL, REST APIs and more, and automations react to new rows, schedules and webhooks.\n\nThis template runs Budibase's own split deployment: the proxy, the app server and the worker, with CouchDB for apps and built-in tables, Redis for sessions and queues, and an S3 store for uploads and published app files. Budibase keeps its own accounts, and the first person to open it creates the admin.",
  replaces: [
    {
      name: "Retool Team",
      url: "https://retool.com/pricing",
      price: "$10 per builder and $5 per end user a month, billed annually",
    },
    {
      name: "Budibase Cloud Premium",
      url: "https://budibase.com/pricing/?deployment=cloud",
      price: "From $299 a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Budibase address, shown on the budibase service in the Ployz dashboard, once the deploy finishes.",
    "Budibase opens on **Create an admin user**. Enter your email and a password of at least 12 characters and choose **Create super admin user**. The first person to open the address becomes the admin, so do it right after the deploy.",
    "Choose **Create** → **Table**, name it, and add columns with **+**, such as a text column and an attachment column. Add rows with the **+** beside the first column.",
    "Choose **Screens** → **Generate app screen** → **Table** above the grid. Budibase creates an app with list and form screens for the table. Choose **Publish**, then **View live app**.",
    "To add your team, choose **Invite users**. Without email set up, pick **Generate passwords for each user** and pass each password on yourself.",
  ],
  faqs: [
    {
      q: "Is self-hosted Budibase free?",
      a: "Yes. Budibase's Community edition is open source under the GPL v3 and free to self-host with unlimited users, apps and automations. Budibase sells an Enterprise license for features such as audit logs, enterprise SSO and custom branding. You pay only for the server.",
    },
    {
      q: "Who can open my Budibase?",
      a: "Anyone with the address reaches Budibase's sign-in page, and published apps open for whoever you share them with. Budibase keeps its own accounts, so there's no Ployz login in front of it: your team signs in to the apps you publish, and public apps and webhooks must open for people without an account. The first person to open the address creates the admin, so do it right after the deploy.",
    },
    {
      q: "Can Budibase use my own PostgreSQL?",
      a: "Yes. Choose **Data tables** → **+** next to **Sources** → **PostgreSQL**, and give it your database's host, port, database name, user and password. Budibase lists its tables to fetch, and you can generate screens on them that read and write the rows in place. For the PostgreSQL template in the same environment, enter its private address, such as `postgres.internal`, and the password from its `POSTGRES_PASSWORD` variable in the dashboard. The template lets Budibase reach private addresses, which it blocks by default, so builders can also point REST and database connections at other services on your Servers.",
    },
    {
      q: "Where does Budibase keep my data?",
      a: "Users, apps and rows in built-in tables live in the couchdb service, on its volume. Uploaded files and published app bundles go to the S3 store, and Redis holds sessions, locks and job queues. The apps, worker and budibase proxy services keep nothing on disk. The template generates the keys that sign sessions and encrypt stored datasource passwords; keep them for the life of the install.",
    },
    {
      q: "Does Budibase send email?",
      a: "Not until you set it up. Without an SMTP server, Budibase sends no invitations or password-reset emails, and **Forgot password** doesn't work. Invites still work: under **Invite users**, pick **Generate passwords for each user**, and Budibase shows a password for each new user to pass on. Add your mail server under **Settings** → **Email** → **SMTP**.",
    },
    {
      q: "Do Budibase's AI features work?",
      a: "Not in this template. Budibase's AI agents and AI column types go through a LiteLLM proxy that upstream runs as an extra service with its own database, and this template leaves it out. Everything else, apps, automations and datasources, works without it.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["postgres", "n8n", "nocodb"],
};

import { group, hex, redis, ref, seaweedfs, secret, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const budibaseVersion = "v4.5.0";

const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10 });
const privateUrl = (key: string, port: number) => `http://${ref(key, "PLOYZ_PRIVATE_DOMAIN")}:${port}`;

const couchdb = service("couchdb", {
  image: "budibase/database:2.1.0",
  healthcheck: { path: "/_up", port: 5984, timeoutSeconds: 120 },
  env: {
    COUCHDB_USER: { value: "budibase", exported: true },
    COUCHDB_PASSWORD: { value: secret(32), exported: true },
    COUCH_DB_URL: { value: "http://${{ COUCHDB_USER }}:${{ COUCHDB_PASSWORD }}@${{ PLOYZ_PRIVATE_DOMAIN }}:5984", exported: true },
    TARGETBUILD: "docker-compose",
    DATA_DIR: "/data",
  },
});

// Budibase refuses datasources on private addresses by default, which rules out every database on the Ployz private
// network. BLACKLIST_IPS replaces that list; this one keeps loopback and the cloud metadata range blocked.
const backend = {
  SELF_HOSTED: "1",
  BUDIBASE_ENVIRONMENT: "PRODUCTION",
  COUCH_DB_URL: ref("couchdb", "COUCH_DB_URL"),
  MINIO_URL: s3.env.S3_ENDPOINT,
  MINIO_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  MINIO_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  AWS_REGION: s3.env.S3_REGION,
  REDIS_URL: cache.env.REDIS_URL,
  REDIS_PASSWORD: cache.env.REDISPASSWORD,
  BLACKLIST_IPS: "127.0.0.0/8,169.254.0.0/16,0.0.0.0/8,::1/128,fe80::/10",
};

const apps = service("apps", {
  image: `budibase/apps:${budibaseVersion}`,
  healthcheck: { path: "/health", port: 4002, timeoutSeconds: 300 },
  env: {
    ...backend,
    PORT: "4002",
    WORKER_URL: privateUrl("worker", 4003),
    JWT_SECRET: { value: hex(32), exported: true },
    API_ENCRYPTION_KEY: { value: hex(32), exported: true },
    INTERNAL_API_KEY: { value: hex(32), exported: true },
  },
});

const worker = service("worker", {
  image: `budibase/worker:${budibaseVersion}`,
  healthcheck: { path: "/health", port: 4003, timeoutSeconds: 300 },
  env: {
    ...backend,
    PORT: "4003",
    APPS_URL: privateUrl("apps", 4002),
    PLATFORM_URL: `https://${ref("budibase", "PLOYZ_PUBLIC_DOMAIN")}`,
    COUCH_DB_USERNAME: ref("couchdb", "COUCHDB_USER"),
    COUCH_DB_PASSWORD: ref("couchdb", "COUCHDB_PASSWORD"),
    JWT_SECRET: ref("apps", "JWT_SECRET"),
    API_ENCRYPTION_KEY: ref("apps", "API_ENCRYPTION_KEY"),
    INTERNAL_API_KEY: ref("apps", "INTERNAL_API_KEY"),
  },
});

// The image's nginx resolves its upstreams through RESOLVER, which defaults to Docker's 127.0.0.11. Budibase signs file
// links for the host minio-service and the proxy rewrites Host to match, but SeaweedFS checks X-Forwarded-Host first,
// which Ployz's ingress sets, so the signed-file route drops it.
const proxyStart = [
  `export RESOLVER=$(awk '/^nameserver/ { print $2; exit }' /etc/resolv.conf)`,
  `sed -i 's|proxy_set_header Host minio-service;|&\\n      proxy_set_header X-Forwarded-Host "";|' /etc/nginx/templates/nginx.conf.template`,
  `exec /docker-entrypoint.sh nginx -g 'daemon off;'`,
].join(" && ");

const proxy = service("budibase", {
  image: `budibase/proxy:${budibaseVersion}`,
  template: { id: "budibase", version },
  startCommand: ["sh", "-c", proxyStart],
  replaceEntrypoint: true,
  healthcheck: { path: "/health", port: 10000, timeoutSeconds: 120 },
  public: { port: 10000 },
  env: {
    APPS_UPSTREAM_URL: privateUrl("apps", 4002),
    WORKER_UPSTREAM_URL: privateUrl("worker", 4003),
    MINIO_UPSTREAM_URL: s3.env.S3_ENDPOINT,
    COUCHDB_UPSTREAM_URL: privateUrl("couchdb", 5984),
  },
});

export default template({
  id: "budibase",
  version,
  requires: ["healthcheck_port"],
  appVersion: "4.5",
  name: "Budibase",
  description: "An open-source low-code builder for internal tools: forms, admin panels and approval apps on its built-in database or your own PostgreSQL.",
  category: "productivity",
  icon: "budibase",
  services: [proxy, apps, worker, couchdb, cache.service, s3.service],
  volumes: [volume("couchdb-data", [{ service: "couchdb", path: "/data" }], { sizeGb: 10 }), ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Budibase", ["budibase", "apps", "worker", "couchdb", "redis", "s3"])],
});
