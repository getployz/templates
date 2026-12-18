import { dragonfly, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const store = dragonfly("dragonfly", { sizeGb: 10 });

export default template({
  id: "dragonfly",
  version: 1,
  appVersion: "2.2",
  name: "Dragonfly",
  description: "A multi-threaded, Redis-compatible in-memory store for caching, queues and sessions.",
  kind: "database",
  category: "database",
  icon: "dragonfly",
  services: [store.service],
  volumes: store.volumes,
});

export const meta: TemplateMeta = {
  tags: ["dragonfly", "dragonflydb", "redis", "cache", "queue", "database", "key-value"],
  website: "https://www.dragonflydb.io",
  repository: "https://github.com/dragonflydb/dragonfly",
  docs: "https://www.dragonflydb.io/docs",
  author: "getployz",
  primaryKeyword: "dragonfly docker",
  secondaryKeywords: [
    "dragonflydb self hosted",
    "dragonfly redis alternative",
    "dragonfly database",
    "redis alternative",
    "dragonfly cloud alternative",
  ],
  title: "Self-host Dragonfly, the multi-threaded Redis alternative",
  summary: "Run Dragonfly, the multi-threaded Redis-compatible store, on a server you rent. Redis clients connect unchanged, with a password and data saved to disk.",
  about: "Dragonfly is an in-memory key-value store that speaks the Redis protocol. Redis clients and libraries connect to it unchanged, and apps use it for the same things: caching, background job queues, sessions, rate limits and pub/sub. Where Redis runs commands on one thread, Dragonfly splits its data across every CPU core, so one Dragonfly on a bigger server takes more traffic and usually holds the same data in less memory.\n\nPick it over Redis or Valkey when one cache is getting busy or large and you'd rather give it a bigger server than run a cluster. This template turns on a password, writes a snapshot of the data to a volume every minute and when Dragonfly stops, and keeps it off the public internet.",
  replaces: [
    {
      name: "Dragonfly Cloud, Flex tier",
      url: "https://www.dragonflydb.io/pricing",
      price: "From $36 a month",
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
    "Dragonfly has no web page or public address. It shows Online on the dragonfly service in the dashboard once it answers its health check.",
    "In the app that uses it, add a variable such as `REDIS_URL` with the value `${{ dragonfly.DRAGONFLY_URL }}`. `DRAGONFLYHOST`, `DRAGONFLYPORT`, `DRAGONFLYUSER` and `DRAGONFLY_PASSWORD` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts Dragonfly first, and your app's Redis client connects to it as it would to Redis.",
  ],
  faqs: [
    {
      q: "Is Dragonfly a drop-in replacement for Redis?",
      a: "For most apps, yes. Redis clients such as redis-py, ioredis, go-redis, Jedis, BullMQ and Sidekiq connect to it unchanged with a `redis://` URL, and it answers the Redis commands caches, queues and sessions use, plus Lua scripts, transactions and pub/sub. It doesn't load Redis modules, so check its command list if your app needs one.",
    },
    {
      q: "Dragonfly, Redis or Valkey?",
      a: "All three work for caching, queues and sessions. Dragonfly uses every CPU core of its server and usually needs less memory for the same data, so it suits one busy or large cache. Redis and Valkey run commands on one thread and are open source; Dragonfly is source-available. For a small app any of them is fine.",
    },
    {
      q: "Is Dragonfly free to self-host?",
      a: "Yes, within its license. Dragonfly 2.1 and later are under the Dragonfly Source-Available License, which lets you run it for free in production up to 100 vCPUs across all your Dragonfly instances, and needs a paid license above that. You may not offer it to others as a standalone database or caching service. It isn't an open-source license.",
    },
    {
      q: "How does my app connect to Dragonfly?",
      a: "Give your app a variable whose value is `${{ dragonfly.DRAGONFLY_URL }}`, under whatever name it reads, usually `REDIS_URL`. The URL includes the password and points at Dragonfly's private address.",
    },
    {
      q: "Does Dragonfly keep data after a restart?",
      a: "Yes. It writes a snapshot of all its data to a volume every minute and again when it stops, and loads it when it starts. If the server loses power, writes since the last snapshot, at most a minute's worth, are lost. A redeploy stops Dragonfly cleanly first, and it saves on the way out, so a redeploy normally loses nothing.",
    },
    {
      q: "How much memory does Dragonfly use?",
      a: "Dragonfly lets its data grow to 80% of the server's free memory when it starts. To cap it, set the variable `DFLY_maxmemory` on the dragonfly service, for example to `2gb`, and deploy. Once full, it refuses writes, as Redis does; set `DFLY_cache_mode` to `true` instead to have it evict old keys like a cache.",
    },
    {
      q: "Does Dragonfly send data anywhere?",
      a: "Once a day it checks for a new release, and that check reports anonymous details such as uptime and hardware to DragonflyDB. Your keys and values never leave your server. The template leaves this default on. Setting the variable `DFLY_version_check` to `false` turns it off, but read Dragonfly's license first: it doesn't allow disabling its usage monitoring.",
    },
    {
      q: "Can I reach Dragonfly from the internet?",
      a: "No. It has no public address. Only services on your Servers' private network reach it, and they need the generated password.",
    },
  ],
  license: "LicenseRef-DSAL",
  licenseNote: "Dragonfly is source-available under the Dragonfly Source-Available License: free in production up to 100 vCPUs across all your instances, paid above that, and not to be offered to others as a standalone database or caching service.",
  verified: "2026-12-18",
  pairsWith: [
    "redis",
    "valkey",
    "postgres",
    "nats",
    "redis-insight",
  ],
};
