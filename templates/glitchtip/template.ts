import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["glitchtip", "sentry", "error-tracking", "observability", "uptime", "postgres"],
  website: "https://glitchtip.com",
  repository: "https://gitlab.com/glitchtip/glitchtip-backend",
  docs: "https://glitchtip.com/documentation",
  author: "getployz",
  primaryKeyword: "sentry self hosted",
  secondaryKeywords: [
    "self hosted sentry alternative",
    "glitchtip self hosted",
    "glitchtip docker",
    "open source error tracking",
    "sentry sdk compatible",
  ],
  title: "Self-hosted Sentry alternative: GlitchTip error tracking",
  summary: "Run GlitchTip, an open-source error tracker that takes events from the Sentry SDKs, on PostgreSQL, Redis and S3 storage on a server you rent.",
  about: "GlitchTip is a lighter, open-source alternative to a self-hosted Sentry. Your apps keep using the official Sentry SDKs: point their DSN at GlitchTip and errors arrive grouped into issues, with stack traces, releases, sourcemaps and email or webhook alerts. It also does uptime checks and takes logs over OpenTelemetry.\n\nIt covers the part of Sentry most small teams use, not all of it: there's no session replay, profiling or AI debugging. In return it runs as one service beside PostgreSQL and Redis instead of Sentry's dozens of containers. This template keeps uploaded sourcemaps and debug files in an S3 store, so the GlitchTip service keeps no volume.",
  replaces: [
    {
      name: "Sentry Team",
      url: "https://sentry.io/pricing/",
      price: "$26 a month billed yearly, or $29 monthly, for 50,000 errors",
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
    "Open your GlitchTip address, shown on the glitchtip service in the dashboard, as soon as the deploy finishes.",
    "Choose **Sign up** and create your account with an email and password. Sign-up closes once this first account exists, so do it before you share the address.",
    "Create your organization, then **Create Project**: pick your app's platform, name the project and create a team for it.",
    "Copy the project's **DSN** into your app's Sentry SDK, such as `sentry_sdk.init(dsn=\"…\")`, and raise a test error. It shows up under **Issues** within seconds.",
  ],
  faqs: [
    {
      q: "Is GlitchTip a drop-in replacement for self-hosted Sentry?",
      a: "For error tracking, mostly. GlitchTip accepts events from the official Sentry SDKs and `sentry-cli`, so you change only the DSN and your sourcemap upload URL. It covers errors, releases, sourcemaps, alerts, performance transactions, uptime checks and logs, but not Sentry's session replay, profiling or AI features.",
    },
    {
      q: "Is self-hosted GlitchTip free?",
      a: "Yes. GlitchTip is open source under the MIT license, with no limit on events or users, so you pay only for the server. Its makers ask self-hosters to [donate](https://liberapay.com/GlitchTip) if it saves them money.",
    },
    {
      q: "Who can open my GlitchTip?",
      a: "Anyone with the address reaches GlitchTip's own sign-in. GlitchTip keeps its own accounts, and your apps send events to the DSN with their own key, so there's no Ployz login in front of it. Sign-up closes once the first account exists, and whoever creates an organization owns it, so sign up and create yours right after the deploy.",
    },
    {
      q: "How do I add teammates?",
      a: "Invites go out by email, so set up email first (see below). Sign-up is closed after the first account, and GlitchTip only invites people who already have one, so on the glitchtip service set `ENABLE_USER_REGISTRATION` to `true` and deploy. Invite them under **Settings** → **Members**, and once they've signed up from the email, set the variable back to `false` and deploy.",
    },
    {
      q: "Where does GlitchTip keep my data?",
      a: "Events, issues, users and settings live in the PostgreSQL service, which drops events older than 90 days. Sourcemaps and debug files go to the S3 store in the template, and Redis holds GlitchTip's task queue and cache. The glitchtip service itself keeps nothing on disk.",
    },
    {
      q: "Why don't alert and invite emails arrive?",
      a: "The template doesn't set up email, so GlitchTip runs without it. Add a Sealed `EMAIL_URL` such as `smtp+tls://user:password@smtp.example.com:587` and a `DEFAULT_FROM_EMAIL` on the glitchtip service, then deploy. Webhook alerts to Slack, Discord or Teams work without email.",
    },
  ],
  verified: "2026-12-10",
  license: "MIT",
  pairsWith: [
    "uptime-kuma",
    "grafana",
    "postgres",
  ],
};

import { group, hex, postgres, redis, seaweedfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "glitchtip", settings: { max_locks_per_transaction: "512" } });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 5, buckets: "glitchtip" });

const app = service("glitchtip", {
  image: "glitchtip/glitchtip:7",
  template: { id: "glitchtip", version: 4 },
  healthcheck: { path: "/_health/", port: 8000, timeoutSeconds: 180 },
  preDeployCommand: ["./bin/run-migrate.sh"],
  preDeployTimeout: 900,
  public: { port: 8000 },
  env: {
    GLITCHTIP_DOMAIN: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CSRF_TRUSTED_ORIGINS: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SECRET_KEY: hex(32),
    DATABASE_URL: db.env.DATABASE_URL,
    VALKEY_URL: cache.env.REDIS_URL,
    SKIP_INIT: "true",
    ENABLE_USER_REGISTRATION: "false",
    AWS_S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    AWS_STORAGE_BUCKET_NAME: "glitchtip",
  },
});

export default template({
  id: "glitchtip",
  version: 4,
  requires: ["healthcheck_port"],
  appVersion: "7",
  name: "GlitchTip",
  description: "A self-hosted Sentry alternative: open-source error tracking that takes events from the Sentry SDKs, on PostgreSQL, Redis and S3 storage.",
  category: "observability",
  icon: "glitchtip",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("GlitchTip", ["glitchtip", "postgres", "redis", "s3"])],
});
