import { config, group, hex, input, inputRef, postgres, redis, ref, rustfs, secret, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 3;

const db = postgres("postgres", { database: "mastodon" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "mastodon", public: true, publicRead: ["accounts", "cache", "custom_emojis", "media_attachments", "preview_card_providers", "preview_cards", "site_uploads"].map((dir) => `mastodon/${dir}/*`),
});

const owner = `username = ENV.fetch("OWNER_USERNAME")
unless Account.find_local(username)
  user = User.new(
    email: ENV.fetch("OWNER_EMAIL"),
    password: ENV.fetch("OWNER_PASSWORD"),
    agreement: true,
    approved: true,
    role: UserRole.find_by!(name: "Owner"),
    confirmed_at: Time.now.utc,
    bypass_registration_checks: true,
    account: Account.new(username: username)
  )
  user.define_singleton_method(:validate_email_dns?) { false }
  user.save!
  user.confirmed_at = nil
  user.mark_email_as_confirmed!
  user.approve!
  Setting.media_cache_retention_period = 14
  puts "Created the owner account @#{username}"
end
`;

const shared: Record<string, EnvInput> = {
  LOCAL_DOMAIN: ref("mastodon", "PLOYZ_PUBLIC_DOMAIN"),
  DB_HOST: db.env.PGHOST,
  DB_PORT: db.env.PGPORT,
  DB_NAME: db.env.PGDATABASE,
  DB_USER: db.env.PGUSER,
  DB_PASS: db.env.PGPASSWORD,
  REDIS_URL: cache.env.REDIS_URL,
};

const rails: Record<string, EnvInput> = {
  ...shared,
  S3_ENABLED: "true",
  S3_ENDPOINT: s3.env.S3_ENDPOINT,
  S3_REGION: s3.env.S3_REGION,
  S3_BUCKET: "mastodon",
  AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  S3_ALIAS_HOST: `${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/mastodon`,
  STREAMING_API_BASE_URL: `wss://${ref("streaming", "PLOYZ_PUBLIC_DOMAIN")}`,
};

const image = "ghcr.io/mastodon/mastodon:v5.0";

const web = service("mastodon", {
  image,
  template: { id: "mastodon", version },
  startCommand: ["bundle", "exec", "puma", "-C", "config/puma.rb"],
  preDeployCommand: "bundle exec rails db:prepare && bundle exec rails runner /opt/ployz/owner.rb",
  preDeployTimeout: 900,
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    RAILS_LOG_LEVEL: "warn",
    SECRET_KEY_BASE: { value: hex(64), exported: true },
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: { value: secret(32), exported: true },
    OWNER_USERNAME: inputRef("OWNER_USERNAME"),
    OWNER_EMAIL: inputRef("OWNER_EMAIL"),
    OWNER_PASSWORD: inputRef("OWNER_PASSWORD"),
    ...rails,
  },
});

const sidekiq = service("sidekiq", {
  image,
  startCommand: ["bundle", "exec", "sidekiq"],
  healthcheck: { command: "test -f /opt/mastodon/tmp/sidekiq_process_has_started_and_will_begin_processing_jobs", timeoutSeconds: 300 },
  env: {
    RAILS_LOG_LEVEL: "error",
    SECRET_KEY_BASE: ref("mastodon", "SECRET_KEY_BASE"),
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: ref("mastodon", "ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY"),
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: ref("mastodon", "ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY"),
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: ref("mastodon", "ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT"),
    ...rails,
  },
});

const streaming = service("streaming", {
  image: "ghcr.io/mastodon/mastodon-streaming:v5.0",
  healthcheck: { path: "/api/v1/streaming/health", port: 4000, timeoutSeconds: 120 },
  public: { port: 4000 },
  env: shared,
});

export default template({
  id: "mastodon",
  version,
  requires: ["healthcheck_port"],
  appVersion: "5.0",
  name: "Mastodon",
  description: "Your own Mastodon server in the fediverse, for yourself or a small community, on PostgreSQL, Redis and S3 storage.",
  category: "social",
  icon: "mastodon",
  inputs: [
    input.string("OWNER_USERNAME", {
      label: "Your username",
      hint: "Your handle on the server, as in @you@your-domain, which can't change later. Letters, digits and underscores, up to 30.",
      required: true,
      pattern: "[A-Za-z0-9_]+",
      maxLength: 30,
    }),
    input.string("OWNER_EMAIL", {
      label: "Your email",
      hint: "You sign in to Mastodon with it. Mastodon makes this account the server's owner.",
      required: true,
      format: "email",
    }),
    input.secret("OWNER_PASSWORD", {
      label: "Your password",
      hint: "8 to 72 characters. You sign in with it; change it later in Mastodon.",
      minLength: 8,
      maxLength: 72,
    }),
  ],
  services: [web, sidekiq, streaming, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("setup", [{ name: "owner.rb", content: owner }], [{ service: "mastodon", path: "/opt/ployz" }]), ...s3.configs],
  groups: [group("Mastodon", ["mastodon", "sidekiq", "streaming", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["mastodon", "fediverse", "activitypub", "social network", "microblogging", "twitter alternative", "postgres", "redis"],
  website: "https://joinmastodon.org",
  repository: "https://github.com/mastodon/mastodon",
  docs: "https://docs.joinmastodon.org/admin/prerequisites/",
  author: "getployz",
  primaryKeyword: "mastodon self hosted",
  secondaryKeywords: [
    "self host mastodon",
    "mastodon docker",
    "mastodon server",
    "single user mastodon instance",
    "mastodon hosting",
  ],
  title: "Self-host Mastodon: your own server in the fediverse",
  summary: "Run your own Mastodon server on PostgreSQL, Redis and S3 storage on a server you rent: your own @handle on your own domain, federated with the fediverse.",
  about:
    "Mastodon is open-source social networking software and the best-known server in the fediverse, the network of independent servers that talk to each other over ActivityPub. People on your server post, reply, boost and follow, and they can follow and talk to anyone on Mastodon, Threads, Pixelfed, PeerTube and other ActivityPub apps.\n\nThis template is for a personal server or a small community: your handle lives on your own domain, so it's yours whatever happens to a big public server, and you set the rules and moderation. It runs Mastodon's official images for the web app, the Sidekiq worker that handles federation and the streaming server for live updates, on PostgreSQL, Redis and an S3 store for media, so none of the Mastodon services keeps a volume.",
  replaces: [
    {
      name: "Masto.host Moon",
      url: "https://masto.host/pricing/",
      price: "$6 a month",
    },
    {
      name: "X Premium",
      url: "https://help.x.com/en/using-x/x-premium",
      price: "$8 a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Mastodon's web app, Sidekiq, streaming server, PostgreSQL and Redis use about 2 GB of memory together.",
  },
  firstSteps: [
    "Open your Mastodon address, shown on the mastodon service in the dashboard, once the deploy finishes. The first deploy prepares the database first, which takes a few minutes.",
    "Choose **Log in** and sign in with the email and password you gave at install. That account is the server's **Owner**, and Mastodon opens on **Follow people to get started**.",
    "Search for a handle there, such as `@Mastodon@mastodon.social`, and choose **Follow** to bring their posts into your home feed. Then choose **New Post**, write your first post and choose **Publish**.",
    "Choose **Administration** → **Server settings** to name your server, write its rules, and choose under **Registrations** whether others may sign up.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mastodon free?",
      a: "Yes. Mastodon is open source under the AGPL 3.0 license, with no limit on accounts or posts. You pay your hosting provider for the server.",
    },
    {
      q: "Can I change my server's domain later?",
      a: "No. Mastodon puts its domain into every handle, as in `@you@social.example.com`, and other servers remember accounts by it, so it must stay the same for the server's whole life. Choose your own domain for the mastodon service when you install. If you add one later, Mastodon takes it as a new server: start over with a fresh install instead.",
    },
    {
      q: "Who can open my Mastodon?",
      a: "Anyone with the address sees your public profile and posts, and other fediverse servers must reach it to federate, so there's no Ployz login in front of it. Mastodon keeps its own accounts, and nobody else can sign up until you open registrations under **Administration** → **Server settings** → **Registrations**, with or without your approval. For a single-user server, leave them closed and add `SINGLE_USER_MODE=true` to the mastodon service to make your profile the home page.",
    },
    {
      q: "Does Mastodon send email?",
      a: "Not until you add an SMTP server. You signed in with a password, so you don't need email to start. For password resets, notifications and sign-up checks, add `SMTP_SERVER`, `SMTP_PORT`, `SMTP_LOGIN`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_ADDRESS` to both the mastodon and sidekiq services and deploy. The mastodon service logs warnings and up and the sidekiq service only errors, because Rails logs a queued mail with its reset or confirmation link at info level; keep them that way.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Mastodon serves images, videos and avatars straight from the S3 store, so browsers and other servers fetch them from the s3 service's address. As on any Mastodon server, anyone with a media file's link can read it, including media in followers-only posts and direct messages, though the links are long and random. Listing, writing and reading account archives still need the generated keys.",
    },
    {
      q: "Where does Mastodon keep my data?",
      a: "Accounts, posts, follows and settings are in the postgres service. Uploaded media, avatars and the cached copies of other servers' media are in the S3 store. Redis holds Sidekiq's job queue and the home feeds. The mastodon, sidekiq and streaming services keep nothing on disk.",
    },
    {
      q: "Will the S3 store fill up?",
      a: "Mastodon keeps copies of other servers' media it shows you, so the store grows as you follow people. The template sets **Media cache retention period** to 14 days on the first deploy, after which Mastodon deletes cached copies and fetches them again when someone looks. Change it under **Administration** → **Server settings** → **Content retention**. The s3 volume starts at 10 GB.",
    },
    {
      q: "Do push notifications work?",
      a: "Not yet. Browser and mobile push notifications need a P-256 key pair (`VAPID_PRIVATE_KEY` and `VAPID_PUBLIC_KEY`), which Ployz can't generate at install yet. Notifications still show in Mastodon whenever it's open, and mobile apps fetch them when you open them.",
    },
    {
      q: "Is full-text search included?",
      a: "Not yet. Without Elasticsearch, Mastodon searches handles, hashtags and the posts you wrote, bookmarked, favourited or were mentioned in. Full-text search of every post needs an Elasticsearch or OpenSearch server, which a small server rarely needs.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 648,
    services: {
      mastodon: 294,
      sidekiq: 243,
      streaming: 35,
      postgres: 46,
      redis: 11,
      s3: 19,
    },
    diskMb: 16,
  },
  pairsWith: ["peertube", "matrix", "discourse", "libretranslate"],
};
