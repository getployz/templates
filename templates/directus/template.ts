import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["directus", "headless-cms", "cms", "rest-api", "graphql", "postgres", "no-code"],
  website: "https://directus.io",
  repository: "https://github.com/directus/directus",
  docs: "https://directus.io/docs/self-hosting/overview",
  author: "getployz",
  primaryKeyword: "directus self hosted",
  secondaryKeywords: [
    "self host directus",
    "directus docker",
    "self hosted headless cms",
    "directus postgres",
    "directus s3",
  ],
  title: "Self-host Directus, the headless CMS and data studio",
  summary: "Run Directus on PostgreSQL, Redis and S3 storage on a server you rent: a no-code data studio with instant REST and GraphQL APIs.",
  about: "Directus puts a no-code app and instant REST and GraphQL APIs on top of a SQL database. You model collections and fields in the browser, your team edits content in a clean studio with roles and permissions, and websites and apps read it through the API.\n\nIt suits a team that wants a headless CMS or an internal data tool without a per-seat bill. This template runs Directus with PostgreSQL for your data, Redis for its cache, and an S3 store for uploaded files and extensions, so the Directus service keeps no volume and can move between servers.",
  replaces: [
    {
      name: "Directus Cloud Core",
      url: "https://directus.io/pricing",
      price: "$99 a month, or $89 a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Directus address, shown on the directus service in the dashboard, as soon as the deploy finishes.",
    "Directus opens on its setup form. Enter your name, email and a password, accept the license, then pick **I'm using Core plan** or paste a license key, and choose **Launch Directus**. Whoever finishes this first becomes the admin, so do it before you share the address.",
    "Choose **Create Collection**, name it (such as `posts`), then **Create Field** to add a `title` input.",
    "Add an item under **Content**. To let your site read it without a token, open **Settings** → **Access Policies** → **Public**, add the collection, set **Read** to **All Access** and save; it's then at `/items/posts` on your Directus address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Directus free?",
      a: "Yes, within limits. Directus is source-available under the [Monospace Sustainable Core License](https://directus.io/license). Without a license key it runs its free Core tier: 3 user seats, 25 collections and 5 Flows. Organizations under $5M in annual revenue and 50 employees can get a free key with no limits through the [Open Innovation Grant](https://directus.com/oig) and paste it in during setup or later under **Settings**.",
    },
    {
      q: "Who can open my Directus?",
      a: "Anyone with the address reaches Directus's own sign-in. Directus keeps its own accounts: websites and apps call its API with their own tokens, and its public API needs no login for collections you open to the public. The first person to finish the setup form becomes the admin, so do it right after the deploy. Invite everyone else under **User Directory**.",
    },
    {
      q: "Where does Directus keep my data?",
      a: "Collections, items, users and settings live in the PostgreSQL service. Uploaded files and extensions you install go to the S3 store in the template, and Redis holds Directus's cache. The directus service itself keeps nothing on disk.",
    },
    {
      q: "Why don't password resets and invite emails arrive?",
      a: "The template doesn't set up email. Add your SMTP server's details on the directus service as `EMAIL_TRANSPORT=smtp`, `EMAIL_FROM`, `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER` and a Sealed `EMAIL_SMTP_PASSWORD`, then deploy.",
    },
  ],
  license: "LicenseRef-MSCL-1.0-GPL",
  licenseNote: "Directus's license is source-available, not OSI open source: free for your own use, but not to offer Directus as a competing service, and each release turns GPL 3.0 after four years.",
  verified: "2026-12-10",
  pairsWith: [
    "n8n",
    "metabase",
    "postgres",
  ],
};

import { group, hex, postgres, redis, seaweedfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "directus" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 5, buckets: "directus" });

const app = service("directus", {
  image: "directus/directus:12",
  template: { id: "directus", version: 5 },
  healthcheck: { path: "/server/ping", port: 8055, timeoutSeconds: 180 },
  public: { port: 8055 },
  env: {
    PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SECRET: hex(32),
    DB_CLIENT: "pg",
    DB_CONNECTION_STRING: db.env.DATABASE_URL,
    REDIS: cache.env.REDIS_URL,
    CACHE_ENABLED: "true",
    CACHE_STORE: "redis",
    CACHE_AUTO_PURGE: "true",
    STORAGE_LOCATIONS: "s3",
    STORAGE_S3_DRIVER: "s3",
    STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    STORAGE_S3_REGION: s3.env.S3_REGION,
    STORAGE_S3_KEY: s3.env.S3_ACCESS_KEY_ID,
    STORAGE_S3_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
    STORAGE_S3_BUCKET: "directus",
    STORAGE_S3_FORCE_PATH_STYLE: "true",
    EXTENSIONS_LOCATION: "s3",
  },
});

export default template({
  id: "directus",
  version: 5,
  requires: ["healthcheck_port"],
  appVersion: "12",
  name: "Directus",
  description: "A headless CMS and no-code data studio with instant REST and GraphQL APIs, on PostgreSQL, Redis and S3 storage.",
  category: "cms",
  icon: "directus",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Directus", ["directus", "postgres", "redis", "s3"])],
});
