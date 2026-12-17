import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, postgres, redis, secret, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "postiz" });
const cache = redis();
const publicUrl = "https://${{ PLOYZ_PUBLIC_DOMAIN }}";
const temporalVersion = "1.32";

const temporalDb = {
  DB: "postgres12",
  DB_PORT: db.env.PGPORT,
  POSTGRES_SEEDS: db.env.PGHOST,
  POSTGRES_USER: db.env.PGUSER,
  POSTGRES_PWD: db.env.PGPASSWORD,
};

const schemaSetup = [
  "set -e",
  "export SQL_PLUGIN=postgres12 SQL_HOST=$POSTGRES_SEEDS SQL_PORT=$DB_PORT SQL_USER=$POSTGRES_USER SQL_PASSWORD=$POSTGRES_PWD",
  "for db in temporal temporal_visibility; do temporal-sql-tool --db $db create || true; temporal-sql-tool --db $db setup-schema -v 0.0; done",
  "temporal-sql-tool --db temporal update-schema -d /etc/temporal/schema/postgresql/v12/temporal/versioned",
  "temporal-sql-tool --db temporal_visibility update-schema -d /etc/temporal/schema/postgresql/v12/visibility/versioned",
  "touch /tmp/schema-ready",
  "exec sleep infinity",
].join("\n");

const temporalAdmin = service("temporal-admin", {
  image: `temporalio/admin-tools:${temporalVersion}`,
  startCommand: ["sh", "-c", schemaSetup],
  replaceEntrypoint: true,
  healthcheck: { command: ["test", "-f", "/tmp/schema-ready"], timeoutSeconds: 120 },
  env: temporalDb,
});

const temporalApi = "http://127.0.0.1:7243/api/v1/namespaces";
const registerNamespace = `wget -qO /dev/null --header 'Content-Type: application/json' --post-data '{"namespace":"default","workflowExecutionRetentionPeriod":"86400s"}' ${temporalApi}`;
const serverWithNamespace = [
  "/etc/temporal/entrypoint.sh & server=$!",
  "trap 'kill -TERM $server; wait $server' TERM INT",
  `until wget -qO /dev/null ${temporalApi}/default || ${registerNamespace}; do kill -0 $server || exit 1; sleep 2; done`,
  "wait $server",
].join("\n");

const temporal = service("temporal", {
  image: `temporalio/server:${temporalVersion}`,
  after: ["temporal-admin"],
  startCommand: ["sh", "-c", serverWithNamespace],
  replaceEntrypoint: true,
  healthcheck: { command: ["wget", "-qO", "/dev/null", `${temporalApi}/default`], timeoutSeconds: 120 },
  env: {
    ...temporalDb,
    BIND_ON_IP: "0.0.0.0",
    DYNAMIC_CONFIG_FILE_PATH: "/etc/temporal/dynamicconfig/postiz.yaml",
  },
});

const app = service("postiz", {
  image: "ghcr.io/gitroomhq/postiz-app:v2.26.3",
  template: { id: "postiz", version: 3 },
  healthcheck: { path: "/auth", port: 5000, timeoutSeconds: 300 },
  public: { port: 5000 },
  env: {
    MAIN_URL: publicUrl,
    FRONTEND_URL: publicUrl,
    NEXT_PUBLIC_BACKEND_URL: `${publicUrl}/api`,
    BACKEND_INTERNAL_URL: "http://localhost:3000",
    JWT_SECRET: hex(32),
    ENCRYPTION_PROVIDER: "local",
    ENCRYPTION_KEY: secret(43, "A-Za-z0-9+/"),
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    TEMPORAL_ADDRESS: "${{ temporal.PLOYZ_PRIVATE_DOMAIN }}:7233",
    IS_GENERAL: "true",
    DISABLE_REGISTRATION: "true",
    RUN_CRON: "true",
    STORAGE_PROVIDER: "local",
    UPLOAD_DIRECTORY: "/uploads",
    NEXT_PUBLIC_UPLOAD_DIRECTORY: "/uploads",
  },
});

export const meta: TemplateMeta = {
  tags: ["postiz", "social-media", "scheduling", "buffer-alternative", "hootsuite-alternative", "temporal", "postgres"],
  website: "https://postiz.com",
  repository: "https://github.com/gitroomhq/postiz-app",
  docs: "https://docs.postiz.com/installation/docker-compose",
  author: "getployz",
  primaryKeyword: "postiz self hosted",
  secondaryKeywords: [
    "self host postiz",
    "postiz docker compose",
    "postiz docker",
    "deploy postiz",
    "buffer alternative self hosted",
  ],
  title: "Self-host Postiz, the open-source social media scheduler",
  summary: "Run Postiz, the open-source Buffer and Hootsuite alternative, with Temporal, PostgreSQL and Redis on a server you rent. Schedule posts to every network.",
  about: "Postiz is an open-source social media scheduler. You write a post once, pick the channels (X, LinkedIn, Bluesky, Mastodon, Threads, Instagram, Facebook, YouTube, TikTok, Reddit, Discord and more), and put it on a shared calendar; Postiz publishes it at that time and shows the results. It has a media library, post previews per network, an AI writing assistant, team members and a public API.\n\nIt suits a creator, agency or small team that wants a Buffer or Hootsuite style calendar without paying per channel or per seat. This template runs Postiz the way its Docker Compose does: the Postiz app, Temporal for its scheduled publishing and emails, PostgreSQL for posts and Temporal's history, and Redis for its cache.",
  replaces: [
    {
      name: "Postiz Cloud Standard",
      url: "https://postiz.com/pricing",
      price: "$29 a month for 5 channels",
    },
    {
      name: "Buffer Essentials",
      url: "https://buffer.com/pricing",
      price: "$5 per channel a month billed yearly",
    },
    {
      name: "Hootsuite Essentials",
      url: "https://www.hootsuite.com/plans",
      price: "$69 per user a month billed yearly",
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
    "Open your Postiz address, shown on the postiz service in the dashboard, once the deploy finishes. The first start sets up the database and Temporal, which takes a minute or two.",
    "Sign up with your email, a password and a company name. The first account owns this Postiz; right after it, Postiz closes sign-up, so do this straight after the deploy.",
    "Connect your first channel when Postiz offers its channel list, or later with **Add Channel**. Bluesky (your handle and an app password) connects straight away; X, LinkedIn and most other networks need an app of your own on that network first (see the FAQ).",
    "Choose **Create Post**, pick the channel, write the post, drop in an image or video, pick a date and time, and choose **Add to Calendar**. Postiz publishes it at that time.",
  ],
  faqs: [
    {
      q: "Is self-hosted Postiz free?",
      a: "Yes. Postiz is open source under the AGPL-3.0, with no limit on channels, posts or team members, so Postiz itself costs only the server. Some networks ask you to register a developer app before you can connect them, and a few, such as X, charge for API access on their side, as the answers below explain.",
    },
    {
      q: "Who can sign in to my Postiz?",
      a: "Only people with a Postiz account. The template sets `DISABLE_REGISTRATION=true`, which is Postiz's own switch: it lets exactly one account sign up on a new install and then refuses everyone else. To add a teammate, set `DISABLE_REGISTRATION` to `false` on the postiz service and deploy, because Postiz checks it for invited people too. Invite them under **Settings** → **Teams** → **Add another member** (until email is set up, untick **Send invitation via email?** and Postiz copies an invite link for you to send). Once they've signed up through the link, set it back to `true` and deploy. While sign-up is open, a stranger could create a separate company of their own, but never sees yours. Postiz keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I connect X, LinkedIn or another network?",
      a: "Each network wants its own developer app, and you paste its keys into Postiz's variables. For LinkedIn: create an app at [linkedin.com/developers](https://www.linkedin.com/developers/apps), add the **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect** products, and set its redirect URL to `https://<your Postiz address>/integrations/social/linkedin`. Then add `LINKEDIN_CLIENT_ID` and a Sealed `LINKEDIN_CLIENT_SECRET` to the postiz service in the dashboard and deploy. **Add Channel** → **LinkedIn** now signs you in. Every network that signs in through its own site follows the same pattern with its own variable names and a redirect URL of `https://<your Postiz address>/integrations/social/<network>`, for example `/integrations/social/x` with `X_API_KEY` and `X_API_SECRET`. The [Postiz provider docs](https://docs.postiz.com/providers/x) list each one.",
    },
    {
      q: "Which channels work without a developer app?",
      a: "Bluesky (your handle and an app password from Bluesky's settings), Nostr, Lemmy, and the blogging channels Dev.to, Hashnode, Medium, WordPress and Listmonk ask only for details you type into the **Add Channel** dialog. X, LinkedIn, Facebook, Instagram, Threads, YouTube, TikTok, Pinterest, Reddit, Mastodon, Discord and Slack need your own app on that network and its keys on the postiz service. Telegram needs a bot instead: set `TELEGRAM_TOKEN` and `TELEGRAM_BOT_NAME` from @BotFather, deploy, then follow the **Add Channel** → **Telegram** steps.",
    },
    {
      q: "Why does this template run Temporal?",
      a: "Postiz needs it. Current Postiz releases hand every scheduled post, retry, email and periodic job to [Temporal](https://temporal.io) workflows, and it won't start without a Temporal server. The template runs `temporalio/server` on the same PostgreSQL as Postiz (in its own `temporal` and `temporal_visibility` databases), with a small `temporal-admin` service that creates and upgrades Temporal's schema; the temporal service registers the `default` namespace Postiz uses on its first start. Upstream's Docker Compose also adds Elasticsearch and a second PostgreSQL for Temporal; this template leaves both out, which saves about 1 GB of memory.",
    },
    {
      q: "Where are my uploads stored? Can I use S3?",
      a: "On the `uploads` volume of the postiz service, which Postiz serves at `/uploads`. Postiz's only object storage option is Cloudflare R2: its storage code always talks to `<account>.r2.cloudflarestorage.com`, so another S3 service can't stand in. To use R2, set `STORAGE_PROVIDER=cloudflare` and the `CLOUDFLARE_*` variables from Postiz's docs on the postiz service. Posts, accounts and settings are in PostgreSQL.",
    },
    {
      q: "Why don't password reset or invite emails arrive?",
      a: "The template doesn't set up email, so Postiz sends none, and new accounts are active without confirming an email. To send mail, add `EMAIL_PROVIDER` (`resend`, `ses` or `nodemailer`), `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` and that provider's keys from Postiz's `.env.example` to the postiz service, then deploy. With a provider set, new accounts must confirm their email.",
    },
    {
      q: "How is this different from Postiz's Docker Compose?",
      a: "It runs the same Postiz image with Temporal, PostgreSQL and Redis. Ployz adds the https address, generates `JWT_SECRET` and an `ENCRYPTION_KEY` (so connected channels' tokens are encrypted in the database), sets the public URLs for you, and closes sign-up after the first account. There's no `.env` file to edit or reverse proxy to set up. Temporal uses `temporalio/server` 1.32 rather than upstream's `temporalio/auto-setup`, which Temporal stopped updating.",
    },
    {
      q: "How do I update Postiz?",
      a: "The template pins a Postiz release, because Postiz publishes only full version tags and `latest`. To move to a newer release, change the postiz service's container image under **Settings** → **Container image** to the new `ghcr.io/gitroomhq/postiz-app:vX.Y.Z` and deploy. Postiz updates its database on start. Temporal is on the 1.32 line; to move to a newer Temporal line, change the image of both the temporal and temporal-admin services to the same new version and deploy.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the postiz service in the dashboard and point its DNS at your server. Postiz reads its address at start, so deploy again after adding it, then update the redirect URL in each network's developer app to the new domain and reconnect those channels.",
    },
  ],
  pairsWith: ["n8n", "wordpress", "umami"],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
};

export default template({
  id: "postiz",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "Postiz",
  description: "An open-source social media scheduler, the self-hosted Buffer and Hootsuite alternative, with Temporal, PostgreSQL and Redis.",
  category: "marketing",
  icon: "postiz",
  services: [app, temporal, temporalAdmin, db.service, cache.service],
  volumes: [volume("uploads", [{ service: "postiz", path: "/uploads" }], { sizeGb: 10 }), ...db.volumes, ...cache.volumes],
  configs: [
    config(
      "temporal-dynamic-config",
      [{ name: "postiz.yaml", content: "limit.maxIDLength:\n  - value: 255\n    constraints: {}\n" }],
      [{ service: "temporal", path: "/etc/temporal/dynamicconfig" }],
    ),
  ],
  groups: [group("Postiz", ["postiz", "temporal", "temporal-admin", "postgres", "redis"])],
});
