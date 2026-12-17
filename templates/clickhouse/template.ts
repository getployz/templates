import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["clickhouse", "olap", "analytics", "columnar database", "sql", "database"],
  website: "https://clickhouse.com",
  repository: "https://github.com/ClickHouse/ClickHouse",
  docs: "https://clickhouse.com/docs",
  author: "getployz",
  primaryKeyword: "clickhouse self hosted",
  secondaryKeywords: [
    "self host clickhouse",
    "clickhouse docker",
    "clickhouse hosting",
    "deploy clickhouse",
    "clickhouse cloud alternative",
  ],
  title: "Self-host ClickHouse on your own server",
  summary: "Run ClickHouse, the open-source columnar database for analytics, on a server you rent. Fast SQL over billions of rows without a per-hour compute bill.",
  about: "ClickHouse is a column-oriented SQL database built for analytics. It answers aggregate queries over billions of rows of events, logs, metrics or clicks in well under a second, and compresses that data to a fraction of its raw size.\n\nHosting it yourself suits you once a hosted warehouse bills more for compute hours than a server costs for the month. This template runs ClickHouse on its long-term support line, with your data on a volume and the username and password you choose at install. Its HTTP interface, with the built-in SQL console at `/play`, is on an https address, and apps in the same project connect over the private network.",
  replaces: [
    {
      name: "ClickHouse Cloud Basic",
      url: "https://clickhouse.com/pricing",
      price: "$0.2181 per compute unit hour plus $25.30 per TB a month, about $186 a month always on",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Give ClickHouse more memory for large joins and more disk as your data grows.",
  },
  firstSteps: [
    "Your ClickHouse address is on the clickhouse service in the dashboard. Open it with `/play` on the end to reach ClickHouse's SQL console.",
    "Enter the username and password you chose at install in the console's top-right fields. Opening the address without them shows nothing but `Ok.`.",
    "Make your first table and query it: run `CREATE TABLE events (time DateTime, name String) ENGINE = MergeTree ORDER BY time`, then `INSERT INTO events VALUES (now(), 'signup'), (now(), 'login')`, then `SELECT name, count() FROM events GROUP BY name`.",
    "Point your app at it. Apps in the same project use the variables `${{ clickhouse.CLICKHOUSE_HOST }}`, `${{ clickhouse.CLICKHOUSE_HTTP_PORT }}` (HTTP) or `${{ clickhouse.CLICKHOUSE_PORT }}` (native), `${{ clickhouse.CLICKHOUSE_USER }}` and `${{ clickhouse.CLICKHOUSE_PASSWORD }}`. Clients elsewhere use the https address on port 443 with the HTTP interface.",
  ],
  faqs: [
    {
      q: "Is self-hosted ClickHouse free?",
      a: "Yes. ClickHouse is open source under the Apache 2.0 license, with no row, query or compute limits when you host it yourself. You pay only for the server.",
    },
    {
      q: "Who can reach my ClickHouse?",
      a: "Anyone can reach its https address, but every query needs your username and password; without them ClickHouse answers 401. Only `/ping` and the bare address answer `Ok.` without them, for health checks. The native protocol on port 9000 isn't on the internet at all, only on your private network. Pick a long password, since the address is public.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Apps, BI tools and SDKs talk to ClickHouse's HTTP interface with a username and password, and can't get past a sign-in page. ClickHouse checks those credentials on every request instead.",
    },
    {
      q: "How do I connect from my laptop or a BI tool?",
      a: "Use the HTTP interface: host is your ClickHouse address, port 443, TLS on, with your username and password. That works with clickhouse-connect (`secure=True`), the JDBC driver (`ssl=true`), Grafana's ClickHouse data source with the HTTP protocol, Metabase, DBeaver and `curl`. `clickhouse-client` uses the native protocol, which stays private.",
    },
    {
      q: "How do I add more users?",
      a: "Your user can manage access with SQL, so run `CREATE USER app IDENTIFIED BY '…'` and `GRANT SELECT ON default.* TO app` in the `/play` console. Give each app its own user with only the grants it needs.",
    },
    {
      q: "How do I change my password?",
      a: "Your user comes from the `CLICKHOUSE_USER` and `CLICKHOUSE_PASSWORD` variables on the clickhouse service, and ClickHouse sets it again on every start. Change `CLICKHOUSE_PASSWORD` in the dashboard and deploy. Apps that reference `${{ clickhouse.CLICKHOUSE_PASSWORD }}` pick up the new one on their next deploy.",
    },
    {
      q: "Which version should I pick?",
      a: "26.8, the default, is ClickHouse's newest long-term support line, fixed until 27 August 2027. 26.3, the previous one, is fixed until 26 March 2027. ClickHouse can upgrade data from an older version in place, but not go back, so don't move an install from 26.8 to 26.3.",
    },
    {
      q: "Why are some system log tables missing?",
      a: "ClickHouse keeps its own logs, such as `system.trace_log` and `system.metric_log`, forever by default, and they slowly fill the volume. Following ClickHouse's advice for servers under 16 GB of memory, the template turns off `metric_log`, `asynchronous_metric_log`, `query_metric_log`, `text_log`, `trace_log`, `background_schedule_pool_log` and `opentelemetry_span_log`, and keeps `query_log`, `query_thread_log`, `query_views_log`, `part_log` and `error_log` for 30 days. An install from before this change keeps its old rows: ClickHouse renames those tables to names ending in `_0` or stops writing to them, and `DROP TABLE system.trace_log` (or any `system.*_0` table) in the `/play` console frees the space.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Tables, users you created with SQL and their grants live on the `clickhouse-data` volume, so they stay across restarts and redeploys.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: [
    "grafana",
    "metabase",
    "postgres",
  ],
};

import { clickhouse, group, input, inputRef, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("clickhouse", (version) => {
  const db = clickhouse("clickhouse", {
    version,
    user: inputRef("USERNAME"),
    password: inputRef("PASSWORD"),
    public: true,
    sizeGb: 20,
    configKey: "config",
  });
  return template({
    id: "clickhouse",
    version: 4,
    requires: ["healthcheck_port"],
    appVersion: version,
    name: "ClickHouse",
    description: "A fast open-source columnar database for analytics, with SQL over HTTP and a built-in SQL console.",
    kind: "database",
    category: "database",
    icon: "clickhouse",
    inputs: [
      input.string("USERNAME", {
        label: "Username",
        hint: "You sign in to ClickHouse with it.",
        required: true,
        default: "default",
        pattern: "[A-Za-z_][A-Za-z0-9_]*",
      }),
      input.secret("PASSWORD", {
        label: "Password",
        hint: "Your ClickHouse address is public, so pick a long one. Every query and the SQL console need it.",
      }),
    ],
    services: [db.service],
    volumes: db.volumes,
    configs: db.configs,
    groups: [group("ClickHouse", ["clickhouse"])],
  });
});
