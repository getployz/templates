import { elasticsearch, group, memcached, postgres, redis, ref, rustfs, service, template, variants, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 2;
const image = "ghcr.io/zammad/zammad:7";

/**
 * The image's entrypoint creates or migrates the database (`zammad-init`). Attachments then go to the S3 store: a fresh
 * install starts on the Database method, so each deploy switches Database to S3.
 */
const init = `set -e
/opt/zammad/bin/docker-entrypoint zammad-init
bundle exec rails r "Setting.set('storage_provider', 'S3') if Setting.get('storage_provider') == 'DB'"
`;

/** The legacy websocket server answers only a WebSocket handshake, with 101 Switching Protocols. */
const websocketHandshake =
  "curl -s -o /dev/null -w '%{http_code}' --max-time 2 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: cGxveXotaGVhbHRoY2hlY2s=' http://127.0.0.1:6042/ | grep -q 101";

function zammad(opts: { search: boolean }) {
  const db = postgres("postgres", { database: "zammad", settings: { max_connections: "200" } });
  const cache = redis("redis");
  const mc = memcached("memcached");
  const s3 = rustfs("s3", { sizeGb: 10, buckets: "zammad" });
  const es = opts.search ? elasticsearch("elasticsearch", { sizeGb: 10 }) : null;

  const shared: Record<string, EnvInput> = {
    POSTGRESQL_HOST: db.env.PGHOST,
    POSTGRESQL_PORT: db.env.PGPORT,
    POSTGRESQL_USER: db.env.PGUSER,
    POSTGRESQL_PASS: db.env.PGPASSWORD,
    POSTGRESQL_DB: db.env.PGDATABASE,
    POSTGRESQL_DB_CREATE: "false",
    REDIS_URL: cache.env.REDIS_URL,
    MEMCACHE_SERVERS: `${mc.env.MEMCACHED_HOST}:${mc.env.MEMCACHED_PORT}`,
    S3_URL: `http://${s3.env.S3_ACCESS_KEY_ID}:${s3.env.S3_SECRET_ACCESS_KEY}@${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}:8333/zammad?region=${s3.env.S3_REGION}&force_path_style=true`,
    RAILS_TRUSTED_PROXIES: "127.0.0.1,::1,10.210.0.0/16,fdcd::/16",
    ...(es
      ? {
          ELASTICSEARCH_ENABLED: "true",
          ELASTICSEARCH_SCHEMA: "http",
          ELASTICSEARCH_HOST: es.env.ELASTICSEARCH_HOST,
          ELASTICSEARCH_PORT: es.env.ELASTICSEARCH_PORT,
          ELASTICSEARCH_USER: es.env.ELASTICSEARCH_USER,
          ELASTICSEARCH_PASS: es.env.ELASTICSEARCH_PASSWORD,
        }
      : { ELASTICSEARCH_ENABLED: "false" }),
  };

  const web = service("zammad", {
    image,
    template: { id: "zammad", version },
    startCommand: ["zammad-nginx"],
    healthcheck: { path: "/", timeoutSeconds: 300 },
    public: { port: 8080 },
    env: {
      NGINX_SERVER_SCHEME: "https",
      ZAMMAD_RAILSSERVER_HOST: ref("railsserver", "PLOYZ_PRIVATE_DOMAIN"),
      ZAMMAD_WEBSOCKET_HOST: ref("websocket", "PLOYZ_PRIVATE_DOMAIN"),
    },
  });

  const rails = service("railsserver", {
    image,
    startCommand: ["zammad-railsserver"],
    preDeployCommand: ["bash", "-c", init],
    preDeployTimeout: 1800,
    healthcheck: { path: "/", port: 3000, timeoutSeconds: 300 },
    env: shared,
  });

  const websocket = service("websocket", {
    image,
    startCommand: ["zammad-websocket"],
    after: ["railsserver"],
    healthcheck: { command: websocketHandshake, timeoutSeconds: 300 },
    env: shared,
  });

  const scheduler = service("scheduler", {
    image,
    startCommand: ["zammad-scheduler"],
    after: ["railsserver"],
    healthcheck: { command: ["grep", "-q", "background-worker", "/proc/1/cmdline"], timeoutSeconds: 300 },
    env: shared,
  });

  const stores = [db, cache, mc, s3, ...(es ? [es] : [])];
  return template({
    id: "zammad",
    version,
    requires: ["healthcheck_port"],
    appVersion: "7",
    name: "Zammad",
    description: "An open-source helpdesk and ticketing system for email, chat, phone and social channels, on PostgreSQL, Redis and S3 storage.",
    category: "support",
    icon: "zammad",
    services: [web, rails, websocket, scheduler, ...stores.map((store) => store.service)],
    volumes: stores.flatMap((store) => store.volumes),
    groups: [group("Zammad", ["zammad", "railsserver", "websocket", "scheduler", ...stores.map((store) => store.service.key)])],
  });
}

export default variants({
  default: "standard",
  variants: {
    standard: {
      name: "Standard",
      description: "Zammad searches tickets in PostgreSQL. Fits a server with 4 GB of memory.",
      spec: zammad({ search: false }),
    },
    search: {
      name: "With Elasticsearch",
      description: "Adds Elasticsearch for fast full-text search across tickets, articles and attachments, and for Zammad's reporting. Fits a server with 8 GB of memory.",
      spec: zammad({ search: true }),
    },
  },
});

export const meta: TemplateMeta = {
  tags: ["zammad", "helpdesk", "ticketing", "customer-support", "service-desk", "postgres", "elasticsearch"],
  website: "https://zammad.org",
  repository: "https://github.com/zammad/zammad",
  docs: "https://docs.zammad.org",
  author: "getployz",
  primaryKeyword: "zammad docker",
  secondaryKeywords: [
    "zammad self hosted",
    "self host zammad",
    "zammad docker compose",
    "zammad hosting",
    "open source helpdesk",
    "zendesk alternative self hosted",
  ],
  title: "Self-host Zammad with Docker, the open-source helpdesk",
  summary: "Run Zammad on PostgreSQL, Redis and S3 storage on a server you rent: tickets from email, chat, phone and social channels in one helpdesk, no per-agent bill.",
  about:
    "Zammad is an open-source helpdesk and ticketing system. It turns email, web forms, live chat, phone calls, Telegram, WhatsApp and other channels into tickets your team works in one place, with groups, owners, states, SLAs, macros, triggers, text modules, a knowledge base, a customer portal and reports. Agents see each other typing, so two people don't answer the same customer.\n\nIt suits a support or IT team that wants a Zendesk or Freshdesk style helpdesk without paying per agent. This template runs Zammad's own image as four services, its web front, the Rails server, the websocket server and the background worker, on PostgreSQL, Redis, Memcached and an S3 store for attachments, so none of the Zammad services keeps a volume. Pick **With Elasticsearch** under **Customize** for fast full-text search through attachments and for reporting.",
  replaces: [
    {
      name: "Zammad hosted Professional",
      url: "https://zammad.com/en/pricing",
      price: "€16 per agent a month, billed yearly",
    },
    {
      name: "Zendesk Suite Team",
      url: "https://www.zendesk.com/pricing/",
      price: "$55 per agent a month billed yearly",
    },
    {
      name: "Freshdesk Growth",
      url: "https://www.freshworks.com/freshdesk/pricing/",
      price: "$15 per agent a month, billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The With Elasticsearch variant needs 8 GB, such as a CX33 at €8.99.",
  },
  firstSteps: [
    "Open your Zammad address, shown on the zammad service in the dashboard, once the deploy finishes. The first deploy creates the database before Zammad starts, which takes about five minutes.",
    "Choose **Set up a new system** and create the administrator account with your name, email and a password of at least 10 characters with 2 lowercase letters, 2 uppercase letters and a digit. The first person to fill this in becomes the admin, so do it right after the deploy.",
    "Name your organization and keep the system URL Zammad fills in. Under **Email Notification**, enter your SMTP server so Zammad can send notifications and password resets, or choose **Skip** and set it up later in **Settings** → **Channels** → **Email**.",
    "Under **Connect Channels**, choose **Email** and enter your support mailbox, so mail sent to it becomes tickets, or choose **Skip** for now.",
    "Choose the **+** at the bottom left, pick **Received Call**, enter a title and a customer, describe the problem and choose **Create**. The ticket shows under **Overviews**, where you assign it, reply and close it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Zammad free?",
      a: "Yes. Zammad is open source under the AGPL-3.0, with every feature in the self-hosted version and no limit on agents, tickets or channels. You pay your hosting provider for the server. The Zammad company sells hosted plans and optional support contracts for self-hosters; you need neither.",
    },
    {
      q: "Who can open my Zammad?",
      a: "Anyone with the address reaches Zammad's own sign-in, and customers use the same address for the customer portal, the knowledge base, web forms and the chat widget. Zammad keeps its own accounts, so there's no Ployz login in front of it. Customers can create their own account from the sign-in page, which lets them open tickets and see only their own; turn that off under **Settings** → **Security** → **Base** → **New User Accounts**. Add agents under **Settings** → **Manage** → **Users**.",
    },
    {
      q: "Do I need Elasticsearch?",
      a: "Not to start. Without it, Zammad searches tickets, users and organizations in PostgreSQL, which is fine for a small team. Elasticsearch adds fast full-text search across every article and attachment, search-based overviews and Zammad's reporting. Pick **With Elasticsearch** under **Customize** when you add the template; it runs Elasticsearch 9 with its own password on the private network and needs a server with 8 GB of memory. Zammad doesn't support OpenSearch.",
    },
    {
      q: "Why don't password-reset and notification emails arrive?",
      a: "Zammad sends them through the notification sender you set in the first-run wizard. If you chose **Skip** there, it has no way to send mail: the request fails and the zammad-scheduler service logs an error, without the reset link. Set your SMTP server under **Settings** → **Channels** → **Email** → **Accounts** → **Notification Sender**. Replies to customers go out through the email account of the ticket's group.",
    },
    {
      q: "Where does Zammad keep my data?",
      a: "Tickets, users, settings and the search index without Elasticsearch live in the PostgreSQL service. Attachments, avatars and inline images go to the S3 store in the template, which each deploy sets as Zammad's storage method if it's on Database. Keep it on S3: the Zammad services have no volume, so the File system method would lose attachments on the next deploy. Redis holds web socket sessions and background jobs, and Memcached is Zammad's cache. The four Zammad services keep nothing on disk.",
    },
    {
      q: "How do updates work?",
      a: "The template follows Zammad 7 releases. Each deploy runs Zammad's own setup first on the zammad-railsserver service, which migrates the database and syncs translations before the new version starts, so a redeploy picks up the latest 7.x release. Moving to Zammad 8 will be a new template version.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the zammad service in the dashboard and point its DNS at your server. Then change **Settings** → **System** → **Base** → **Fully Qualified Domain Name** to it, since Zammad uses that name in the links of its emails.",
    },
  ],
  pairsWith: ["n8n", "metabase", "chatwoot", "snipe-it"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
};
