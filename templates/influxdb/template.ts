import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["influxdb", "influxdb 3", "time series", "time-series database", "metrics", "iot", "sql", "database"],
  website: "https://www.influxdata.com/products/influxdb/",
  repository: "https://github.com/influxdata/influxdb",
  docs: "https://docs.influxdata.com/influxdb3/core/",
  author: "getployz",
  primaryKeyword: "influxdb self hosted",
  secondaryKeywords: [
    "self host influxdb",
    "influxdb docker",
    "influxdb 3 core docker",
    "influxdb hosting",
    "influxdb explorer",
    "time series database hosting",
  ],
  title: "Self-host InfluxDB 3 Core on your own server",
  summary: "Run InfluxDB 3 Core, the time-series database, on a server you rent, with the InfluxDB 3 Explorer UI behind your Ployz login and a token made at install.",
  about: "InfluxDB is the time-series database behind a great many metrics, sensor and IoT setups: you write timestamped points such as a temperature or a CPU reading, and query them back over time. Telegraf, Home Assistant, Grafana, Node-RED and most monitoring tools speak to it.\n\nThis template runs InfluxDB 3 Core, the open-source InfluxDB 3, which stores your data as Parquet files on a volume and answers SQL and InfluxQL. Its HTTP API is on an https address, guarded by an admin token the template makes at install, and it also takes writes in the v1 and v2 APIs older clients use. Next to it runs InfluxDB 3 Explorer, InfluxData's web UI for writing, querying and charting your data and making tokens, already connected to your database and behind your Ployz login.",
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. InfluxDB and Explorer idle at under 200 MB together; memory grows with how much recent data you query.",
  },
  firstSteps: [
    "Your Explorer address is on the **influxdb-explorer** service in the dashboard. Open it and choose **Continue with Ployz**.",
    "Explorer asks you to accept InfluxData's terms, and whether to share usage analytics with InfluxData. Tick the terms, choose for analytics, then **Start using InfluxDB 3 Explorer**, and skip or take the tutorial. Explorer is already connected to your InfluxDB.",
    "Open **Manage Databases**, choose **Create New**, name it `home` and choose **Create Database**.",
    "Open **Write Data** → **Dev Data**, pick `home` as the database, enter `temperature,room=kitchen value=21.5` under **Line Protocol Data** and choose **Write Data**.",
    "Open **Query Data** → **Data Explorer**, pick `home` under **Schema**, enter `SELECT * FROM temperature` and choose **Run**. Your point comes back.",
    "For an app in the same project, add `INFLUXDB_URL` = `${{ influxdb.INFLUXDB_URL }}` and `INFLUXDB_TOKEN` = `${{ influxdb.INFLUXDB_TOKEN }}` to its variables and deploy it. For Telegraf, Home Assistant or Grafana elsewhere, make a token in Explorer under **Security** → **Manage Tokens** and use the address on the **influxdb** service.",
  ],
  faqs: [
    {
      q: "Is self-hosted InfluxDB free?",
      a: "Yes. InfluxDB 3 Core is open source under the MIT or Apache 2.0 license, at your choice, with no limit on databases, writes or retention, so you pay only for the server. The Explorer web UI is free to use but under InfluxData's own license, not an open-source one. InfluxDB 3 Enterprise, with compaction, high availability and long-range queries, is a paid product the template doesn't run.",
    },
    {
      q: "Who can reach my InfluxDB?",
      a: "InfluxDB's API is on an https address so Telegraf, Home Assistant and other clients can write from anywhere, but every request needs a token; without one, InfluxDB answers only its `/health` check. Explorer holds the admin token, so it sits behind your Ployz login: only members of your Ployz organization can open it. Any service on your servers can also reach Explorer's private address without that login, so run only services you trust there.",
    },
    {
      q: "Where do I get a token?",
      a: "Apps in the same project use the admin token the template made, by reference: `${{ influxdb.INFLUXDB_TOKEN }}`. It's sealed, so the dashboard never shows it. For anything outside the project, open Explorer, go to **Security** → **Manage Tokens**, choose **Create New** → **Admin Token**, give it a name, choose **Create Admin Token** and copy the token it shows; Explorer shows it only once. InfluxDB 3 Core has only admin tokens, which can read and write every database, so give each device or app its own and delete one from the same page to revoke it. Don't delete or regenerate the `_admin` token: Explorer and apps in the project use it, and a redeploy doesn't bring it back.",
    },
    {
      q: "How do I send data from Telegraf or Home Assistant?",
      a: "Point them at the influxdb service's https address on port 443, with a token from **Manage Tokens**. Telegraf's `outputs.influxdb_v2` works as is: set `urls` to the address, `token` to your token, `organization` to anything, and `bucket` to the database name. Home Assistant's InfluxDB integration works with API version 2 the same way, with the database name as the bucket. InfluxDB creates a database and its tables the first time something writes to them.",
    },
    {
      q: "How do I use it with Grafana?",
      a: "Install the Grafana template in the same environment, add an **InfluxDB** data source, choose **SQL** as the query language, set the URL to `${{ influxdb.INFLUXDB_URL }}`'s value, which is the influxdb service's private address on port 8181 such as `http://influxdb.internal:8181`, the database to yours and the token to one from **Manage Tokens**, with **Insecure Connection** on, since traffic stays on your private network. InfluxQL works too, with the token as an `Authorization: Token …` header.",
    },
    {
      q: "Why does a query over more than a few days fail?",
      a: "InfluxDB 3 Core keeps each 10 minutes of data in its own Parquet file and, by default, lets one query read at most 432 of them, about 72 hours of one table. A longer range fails with a file limit error. Query shorter ranges, or raise the limit: add `INFLUXDB3_QUERY_FILE_LIMIT` with a larger number, such as `2000`, to the influxdb service's variables and deploy. Queries over many files use more memory, so give the server room. InfluxDB 3 Enterprise compacts old files so long ranges stay fast.",
    },
    {
      q: "How do I keep data only for a while?",
      a: "Give a database a retention period when you create it in Explorer under **Manage Databases**, such as 30 days, and InfluxDB deletes older data on its own. Without one, data is kept until you delete it.",
    },
    {
      q: "Where does InfluxDB keep my data?",
      a: "On the influxdb-data volume, mounted at `/var/lib/influxdb3`: the write-ahead log, Parquet files, the catalog of databases and tokens, and Processing Engine plugins. It starts at 10 GB; grow it in the dashboard under the volume's **Settings** → **Storage limit**. Explorer keeps its saved queries, dashboards and settings on its own 1 GB influxdb-explorer-data volume. Ployz snapshots both before each deploy and hourly when they change; to keep copies off the server, add your own S3 bucket under **Organization** → **Backups**.",
    },
    {
      q: "Is this InfluxDB 2 or InfluxDB 1?",
      a: "Neither: it's InfluxDB 3 Core, which replaced both as InfluxData's open-source database. It takes writes in the v1 (`/write`) and v2 (`/api/v2/write`) APIs and answers InfluxQL on `/query`, so most clients built for 1.x and 2.x work, but Flux queries, the InfluxDB 2 UI, tasks and organizations don't exist in 3. Moving data from an old InfluxDB means exporting it as line protocol and writing it here.",
    },
  ],
  license: "MIT OR Apache-2.0",
  licenseNote: "InfluxDB 3 Core is open source under MIT or Apache 2.0; the InfluxDB 3 Explorer web UI that comes with it is free to use under InfluxData's own license, which isn't open source.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 170,
    services: {
      influxdb: 70,
      explorer: 100,
    },
    diskMb: 10,
  },
  pairsWith: ["grafana", "node-red", "n8n"],
};

import { group, hex, ref, secret, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const influxdb = service("influxdb", {
  image: "influxdb:3-core",
  template: { id: "influxdb", version },
  startCommand: [
    "sh",
    "-c",
    `umask 077 && printf '{"token":"%s","name":"_admin"}' "$INFLUXDB_TOKEN" > /tmp/admin-token.json && exec influxdb3 serve --admin-token-file /tmp/admin-token.json`,
  ],
  healthcheck: { path: "/health", port: 8181, timeoutSeconds: 120 },
  public: { port: 8181 },
  env: {
    INFLUXDB3_NODE_ID: "ployz",
    INFLUXDB3_OBJECT_STORE: "file",
    INFLUXDB3_DATA_DIR: "/var/lib/influxdb3/data",
    INFLUXDB3_PLUGIN_DIR: "/var/lib/influxdb3/plugins",
    INFLUXDB3_DISABLE_AUTHZ: "health",
    INFLUXDB3_DISABLE_TELEMETRY_UPLOAD: "true",
    INFLUXDB_TOKEN_SECRET: secret(48, "a-zA-Z0-9"),
    INFLUXDB_TOKEN: { value: "apiv3_${{ INFLUXDB_TOKEN_SECRET }}", exported: true },
    INFLUXDB_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8181", exported: true },
  },
});

const explorer = service("explorer", {
  image: "influxdata/influxdb3-ui:1.12.0",
  healthcheck: { path: "/api/health", port: 8080, timeoutSeconds: 120 },
  public: {
    port: 8080,
    login: true,
    appAuthOff:
      "Explorer has no accounts of its own for InfluxDB 3 Core: it uses the admin token the template hands it in DEFAULT_API_TOKEN, so the Ployz login is what keeps it yours.",
  },
  env: {
    UI_MODE: "admin",
    DEFAULT_INFLUX_SERVER: ref("influxdb", "INFLUXDB_URL"),
    DEFAULT_API_TOKEN: ref("influxdb", "INFLUXDB_TOKEN"),
    DEFAULT_SERVER_NAME: "InfluxDB",
    SESSION_SECRET_KEY: hex(32),
    COOKIE_SECURE: "true",
  },
});

export default template({
  id: "influxdb",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3",
  name: "InfluxDB",
  description: "InfluxDB 3 Core, the time-series database for metrics and sensor data, with the InfluxDB 3 Explorer UI behind your Ployz login.",
  kind: "database",
  category: "database",
  icon: "influxdb",
  services: [influxdb, explorer],
  volumes: [
    volume("influxdb-data", [{ service: "influxdb", path: "/var/lib/influxdb3" }], { sizeGb: 10 }),
    volume("explorer-data", [{ service: "explorer", path: "/db" }], { sizeGb: 1 }),
  ],
  groups: [group("InfluxDB", ["influxdb", "explorer"])],
});
