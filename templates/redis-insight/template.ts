import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const databases = readFileSync(new URL("./files/databases.js", import.meta.url), "utf8");

/**
 * Redis Insight has no accounts, so the Ployz login gates it. A database's generated password is Sealed and can't be
 * typed into Redis Insight's connection form, so `databases.js` turns each `DATABASE_URL_<NAME>` variable holding a
 * `redis://` or `rediss://` URL into Redis Insight's pre-setup databases file before it starts. The image's entrypoint
 * runs its own command, so the start command replaces it and calls it after the script.
 */
const app = service("redis-insight", {
  image: "redis/redisinsight:3.12",
  template: { id: "redis-insight", version },
  startCommand: ["sh", "-c", "node /etc/redis-insight-ployz/databases.js && exec ./docker-entry.sh node redisinsight/api/dist/src/main"],
  replaceEntrypoint: true,
  healthcheck: { path: "/api/health", timeoutSeconds: 60 },
  public: {
    port: 5540,
    login: true,
    appAuthOff:
      "Redis Insight has no accounts of its own and signs in to each database from its `DATABASE_URL_<NAME>` variable, so the Ployz login is what keeps it yours.",
  },
  env: {
    RI_APP_HOST: "::",
    RI_ENCRYPTION_KEY: hex(32),
    RI_PRE_SETUP_DATABASES_PATH: "/tmp/ployz-databases.json",
    RI_STDOUT_LOGGER: "true",
    RI_FILES_LOGGER: "false",
  },
});

export default template({
  id: "redis-insight",
  version,
  requires: ["login"],
  appVersion: "3.12",
  name: "Redis Insight",
  description: "Redis's own GUI: browse and edit keys, run commands in a workbench, and profile memory and slow queries, behind your Ployz login.",
  category: "development",
  icon: "redis-insight",
  services: [app],
  volumes: [volume("redis-insight-data", [{ service: "redis-insight", path: "/data" }], { sizeGb: 1 })],
  configs: [config("settings", [{ name: "databases.js", content: databases }], [{ service: "redis-insight", path: "/etc/redis-insight-ployz" }])],
  groups: [group("Redis Insight", ["redis-insight"])],
});

export const meta: TemplateMeta = {
  tags: ["redis insight", "redisinsight", "redis", "valkey", "redis gui", "database admin", "gui"],
  website: "https://redis.io/insight/",
  repository: "https://github.com/redis/RedisInsight",
  docs: "https://redis.io/docs/latest/develop/tools/insight/",
  author: "getployz",
  primaryKeyword: "redis insight docker",
  secondaryKeywords: ["redisinsight docker compose", "self host redis insight", "redis web ui", "redis gui docker", "valkey gui", "deploy redis insight"],
  title: "Self-host Redis Insight with Docker, behind your Ployz login",
  summary: "Run Redis Insight, Redis's own GUI, behind your Ployz login, and browse keys, run commands and analyze memory on your Redis and Valkey databases.",
  about:
    "Redis Insight is the official GUI for Redis, made by Redis. It browses your keys as a list or a tree and edits strings, hashes, lists, sets, sorted sets, streams and JSON in place. Its Workbench runs commands with autocomplete and shows the results as tables and charts, and it analyzes memory use by key pattern, lists slow queries, profiles live commands and watches pub/sub channels.\n\nThis template runs Redis Insight from its official Docker image behind your Ployz login. Instead of a connection form asking for a password, Redis Insight opens straight into the databases you've handed it by reference: add a `DATABASE_URL_<NAME>` variable such as `${{ redis.REDIS_URL }}`, and that database appears in Redis Insight's list, signed in with its own password. It works with the redis, valkey and dragonfly templates, and with the Redis of any app template. Your databases never need a public port.",
  replaces: [
    { name: "TablePlus", url: "https://tableplus.com/pricing", price: "$99 per device, one-time" },
  ],
  minServer: { memoryGb: 1, diskGb: 5 },
  monthlyCost: {
    usd: 0,
    note: "Redis Insight needs about 120 MB of memory and a 1 GB volume for its settings, so it fits on the Server that runs your Redis at no extra cost.",
  },
  firstSteps: [
    "Add Redis Insight to the environment that runs your Redis, from **Create** → **Template** on its canvas, and deploy.",
    "Hand Redis Insight your database: on the redis-insight service's **Variables**, choose **New Variable**, enter `DATABASE_URL_REDIS` as the key and `${{ redis.REDIS_URL }}` as the value, then **Deploy** and **Confirm** that Redis Insight may read the database's password. Use your Redis service's name in place of `redis`, and `${{ valkey.VALKEY_URL }}` for Valkey.",
    "Open the address shown on the redis-insight service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz.",
    "Redis Insight asks you to accept its license terms and pick whether to share usage data. Accept, and your database appears in the list under the variable's name.",
    "Open the database. In **Browse**, choose **Add key** to add your first key, or open **Workbench** and run a command such as `INFO memory`.",
  ],
  faqs: [
    {
      q: "Is Redis Insight free?",
      a: "Yes, Redis Insight costs nothing. It's source-available under the Server Side Public License (SSPL), not OSI open source: you can run it for yourself and your team, and only offering Redis Insight itself as a service to others obliges you to publish your source. You pay only for the server.",
    },
    {
      q: "How do I sign in to Redis Insight?",
      a: "With your Ployz account. Redis Insight's address asks for your Ployz login first. Redis Insight has no accounts of its own, and it signs in to each database you've handed it with that database's own password, so there's nothing else to type.",
    },
    {
      q: "Who can open my Redis Insight?",
      a: "Members of your Ployz organization, and each of them can open every database you've added. To let someone in, invite them to your Ployz organization. Add only databases everyone in your organization may open. The Ployz login guards Redis Insight's address, but any service on your servers can reach Redis Insight's private address and open those databases through it without a password, so run only services you trust there.",
    },
    {
      q: "How do I connect Redis Insight to my database?",
      a: "A database's generated password is sealed, so the dashboard never shows it. Hand it over by reference instead: put Redis Insight in the same environment as the database, and add a variable to the redis-insight service named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_REDIS` = `${{ redis.REDIS_URL }}`, `${{ valkey.VALKEY_URL }}` or `${{ dragonfly.DRAGONFLY_URL }}`. After a deploy, it's in Redis Insight's list as `<name>` in lower case. Add one variable per database. A `redis://` or `rediss://` URL with your own host and password works too, for a Redis outside the environment, and removing a variable removes its database from the list on the next deploy.",
    },
    {
      q: "Can I add a database from Redis Insight's own form?",
      a: "Yes, for a database whose password you know, such as a hosted Redis. Choose **Connect existing database** on the database list. Redis Insight keeps it on its volume, with the password encrypted by a key the template generates, so it stays across redeploys.",
    },
    {
      q: "Where does Redis Insight keep its data?",
      a: "On a 1 GB volume: your license choice, settings, Workbench history and the databases you add from its own form. Your data stays in your Redis. The databases from `DATABASE_URL_` variables are read again on every start.",
    },
    {
      q: "Does Redis Insight work with Valkey and Dragonfly?",
      a: "Yes. Valkey and Dragonfly speak the Redis protocol, so Redis Insight browses their keys and runs commands on them. A few views built for Redis 8 features, such as some Redis Query Engine screens, need a Redis that has them.",
    },
  ],
  pairsWith: ["redis", "valkey", "dragonfly"],
  license: "SSPL-1.0",
  licenseNote: "Redis Insight is source-available under the Server Side Public License: free to run for yourself and your team, but offering it as a service to others obliges you to publish the source of everything you run it with.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 122,
    services: {
      "redis-insight": 122,
    },
    diskMb: 2,
  },
};
