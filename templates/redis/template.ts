import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["redis", "cache", "queue", "database"],
  website: "https://redis.io",
  repository: "https://github.com/redis/redis",
  docs: "https://redis.io/docs/",
  author: "getployz",
  primaryKeyword: "redis hosting",
  secondaryKeywords: [
    "host redis",
    "redis docker",
    "self hosted redis",
    "deploy redis",
  ],
  title: "Host Redis on your own server",
  summary: "Run Redis 8.2 or 7.2 on a server you rent, with a password and data saved to disk. Use it for caching, queues and sessions next to your app.",
  about: "Redis is an in-memory data store. Apps use it for caching, background job queues, sessions and rate limits, because it keeps data in memory and answers fast.\n\nHosting it yourself suits you when a hosted Redis charges per command or per GB and your app already runs on a server. This template turns on a password, saves data to disk so it survives a restart, and keeps it off the public internet.",
  replaces: [
    {
      name: "Redis Cloud Essentials",
      url: "https://redis.io/pricing/",
      price: "From $5 a month",
    },
    {
      name: "Upstash Redis, fixed 250 MB",
      url: "https://upstash.com/pricing/redis",
      price: "$10 a month",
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
    "In the app that uses it, add a variable such as `REDIS_URL` with the value `${{ redis.REDIS_URL }}`. `REDISHOST`, `REDISPORT`, `REDISUSER` and `REDISPASSWORD` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts Redis first.",
    "To reach it from your laptop, run `ployz service port-forward redis 6379:6379`.",
  ],
  faqs: [
    {
      q: "How does my app connect to Redis?",
      a: "Give your app a variable whose value is `${{ redis.REDIS_URL }}`. It includes the password and points at Redis's private address.",
    },
    {
      q: "Does Redis keep data after a restart?",
      a: "Yes. The template saves Redis data to a volume, so it loads again when Redis restarts or you redeploy.",
    },
    {
      q: "Can I reach Redis from the internet?",
      a: "No. It has no public address. Your services reach it over the private network, and you reach it from your laptop with `ployz service port-forward`.",
    },
    {
      q: "How do I back up Redis?",
      a: "Save a copy with `redis-cli --rdb` through `ployz exec` and keep it off your servers. [Back up a database](/docs/services/databases#back-up-a-database) has the command.",
    },
    {
      q: "Can I move to another version of Redis later?",
      a: "Pick the version when you install; the newest one is the default. Changing the version of a running database isn't a setting you flip: a newer Redis loads an older save file, but an older Redis can't load one a newer Redis wrote. Dump the data, install the version you want next to it, and restore the dump there.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-11",
  pairsWith: [
    "postgres",
    "mysql",
    "mongodb",
    "redis-insight",
  ],
};

import { redis, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("redis", (version) => {
  const db = redis("redis", { version });
  return template({
    id: "redis",
    version: 5,
    appVersion: version,
    name: "Redis",
    description: "An in-memory data store for caching, queues and sessions.",
    kind: "database",
    category: "database",
    icon: "redis",
    services: [db.service],
    volumes: db.volumes,
  });
});
