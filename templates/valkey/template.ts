import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["valkey", "redis", "cache", "queue", "database", "key-value"],
  website: "https://valkey.io",
  repository: "https://github.com/valkey-io/valkey",
  docs: "https://valkey.io/docs/",
  author: "getployz",
  primaryKeyword: "valkey docker",
  secondaryKeywords: [
    "redis alternative open source",
    "redis alternative",
    "valkey self hosted",
    "valkey hosting",
    "open source redis",
  ],
  title: "Self-host Valkey, the open-source Redis alternative",
  summary: "Run Valkey 9.2 or 8.1, the BSD-licensed fork of Redis, on a server you rent. Redis clients connect to it unchanged, with a password and data saved to disk.",
  about: "Valkey is an in-memory key-value store. Redis contributors forked it from Redis 7.2.4 in 2024, when Redis left its BSD license, and launched it under the Linux Foundation. It speaks the Redis protocol and keeps the Redis 7.2 commands, so Redis clients and libraries connect unchanged, and apps use it the same way: caching, background job queues, sessions, rate limits and pub/sub.\n\nPick it over Redis when you want a cache that stays under a permissive open-source license, run by a foundation with AWS, Google, Oracle and others contributing. This template turns on a password, saves data with both an append-only file and snapshots so it survives restarts and redeploys, and keeps Valkey off the public internet.",
  replaces: [
    {
      name: "DigitalOcean Managed Caching for Valkey",
      url: "https://www.digitalocean.com/pricing/managed-databases",
      price: "From $15 a month",
    },
    {
      name: "Aiven for Valkey, Startup",
      url: "https://aiven.io/pricing/valkey",
      price: "From $19 a month",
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
    "Valkey has no web page or public address. It shows Online on the valkey service in the dashboard once it answers its health check.",
    "In the app that uses it, add a variable such as `REDIS_URL` with the value `${{ valkey.VALKEY_URL }}`. `VALKEYHOST`, `VALKEYPORT`, `VALKEYUSER` and `VALKEY_PASSWORD` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts Valkey first, and your app's Redis client connects to it as it would to Redis.",
  ],
  faqs: [
    {
      q: "Is Valkey a drop-in replacement for Redis?",
      a: "For most apps, yes. Redis clients such as redis-py, ioredis, go-redis, Jedis and Sidekiq connect to it unchanged with a `redis://` URL, and apps that use the Redis 7.2 commands work as they do on Redis. Redis 8 added commands and modules after the fork, such as vector sets and the built-in JSON and search, that this Valkey doesn't have, so check those if your app needs Redis 8.",
    },
    {
      q: "Why choose Valkey over Redis?",
      a: "Valkey stays under the permissive BSD 3-Clause license and is run by the Linux Foundation. Redis 8 is offered under AGPLv3, RSALv2 or SSPLv1, so its open-source option is copyleft. Pick Redis if your app needs a Redis 8 command or module; for caches, queues and sessions on Redis 7.2 commands, Valkey works the same.",
    },
    {
      q: "How does my app connect to Valkey?",
      a: "Give your app a variable whose value is `${{ valkey.VALKEY_URL }}`, under whatever name it reads, usually `REDIS_URL`. The URL includes the password and points at Valkey's private address.",
    },
    {
      q: "Does Valkey keep data after a restart?",
      a: "Yes. The template writes every change to an append-only file and saves a snapshot every minute when something changed, both on a volume, so data loads again when Valkey restarts or you redeploy.",
    },
    {
      q: "Can I reach Valkey from the internet?",
      a: "No. It has no public address. Only services on your Servers' private network reach it, and they need the generated password.",
    },
    {
      q: "Can I move my app from Redis to Valkey?",
      a: "Yes. Deploy Valkey next to Redis, point your app's variable at `${{ valkey.VALKEY_URL }}` and redeploy the app. Valkey starts empty: a cache refills on its own, and queued jobs or sessions left in Redis stay there, so let queues drain first.",
    },
  ],
  license: "BSD-3-Clause",
  verified: "2026-12-11",
  pairsWith: [
    "postgres",
    "mysql",
    "mongodb",
    "redis",
    "redis-insight",
  ],
};

import { template, trackVariants, valkey } from "../../src/helpers.ts";

export default trackVariants("valkey", (version) => {
  const cache = valkey("valkey", { version });
  return template({
    id: "valkey",
    version: 3,
    appVersion: version,
    name: "Valkey",
    description: "The open-source Redis fork: an in-memory store for caching, queues and sessions.",
    kind: "database",
    category: "database",
    icon: "valkey",
    services: [cache.service],
    volumes: cache.volumes,
  });
});
