import { group, input, inputRef, surrealdb, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const db = surrealdb("surrealdb", { password: inputRef("PASSWORD"), public: true, sizeGb: 10 });

export default template({
  id: "surrealdb",
  version: 1,
  kind: "database",
  requires: ["healthcheck_port"],
  appVersion: "4.1",
  name: "SurrealDB",
  description: "A multi-model database for documents, graphs, vectors and full-text search in one place, with its API on an https address.",
  category: "database",
  icon: "surrealdb",
  inputs: [
    input.secret("PASSWORD", {
      label: "Root password",
      hint: "At least 16 characters, with no spaces at the start or end. You, SurrealDB Studio and your apps sign in as root with it, and the database's address is public, so save it in your password manager.",
      minLength: 16,
      maxLength: 128,
    }),
  ],
  services: [db.service],
  volumes: db.volumes,
  groups: [group("SurrealDB", ["surrealdb"])],
});

export const meta: TemplateMeta = {
  tags: ["surrealdb", "database", "multi-model", "graph database", "document database", "vector database", "surrealql"],
  website: "https://surrealdb.com",
  repository: "https://github.com/surrealdb/surrealdb",
  docs: "https://surrealdb.com/docs",
  author: "getployz",
  primaryKeyword: "surrealdb docker",
  secondaryKeywords: [
    "self host surrealdb",
    "surrealdb hosting",
    "surrealdb server",
    "surrealdb cloud alternative",
    "surrealdb studio",
  ],
  title: "Self-host SurrealDB, the multi-model database",
  summary: "Run SurrealDB on a server you rent: documents, graphs, vectors and full-text search in one database, with its API on an https address for your apps and Studio.",
  about: "SurrealDB is a database that holds documents, graph relations, vectors, time series and full-text indexes in one place, and queries them all with SurrealQL, a SQL-like language. Records link to each other directly, so you walk a graph without joins; live queries push changes to your app; and its permissions let a browser or mobile app talk to the database straight away. It has SDKs for JavaScript, Python, Rust, Go, Java, .NET and more.\n\nHosting it yourself suits you once a hosted database costs more than the server it could share with your apps. This template runs SurrealDB 4.1 as a single node with its data on a volume, and a root password you choose at install. Apps in the same project connect over the private network, and its https address serves the HTTP and WebSocket APIs, so SurrealDB Studio and code outside your servers connect too.",
  replaces: [
    {
      name: "SurrealDB Cloud instance",
      url: "https://surrealdb.com/pricing",
      price: "From $0.021 a node hour, about $15 a month always on, before storage",
    },
    {
      name: "SurrealDB Earth Pro",
      url: "https://surrealdb.com/pricing",
      price: "$15 a month for 10M requests and 25 GB, then usage",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "SurrealDB shows Online on the surrealdb service in the dashboard once it answers its health check. Its address on the service is for database clients, not a web page: a browser that opens it is sent on to SurrealDB's website.",
    "Open [SurrealDB Studio](https://surrealdb.com/studio), as the desktop app (no account needed) or at studio.surrealdb.com (with a free SurrealDB account), and create a connection: protocol **WSS**, your address from the dashboard, **Root** sign-in, username `root` and the password you chose at install.",
    "In the **Query** view, on the `main` namespace and `main` database, run `CREATE person:ada SET name = 'Ada', langs = ['en', 'fr'];` then `SELECT * FROM person;`. The record comes back, and it's on the database's volume, so it survives a redeploy.",
    "Connect your app. Apps in the same project add the variables `SURREAL_URL` with `${{ surrealdb.SURREAL_URL }}`, `SURREAL_USER` with `${{ surrealdb.SURREAL_USER }}` and `SURREAL_PASSWORD` with `${{ surrealdb.SURREAL_PASS }}`, then deploy. Better, define a user for each app with `DEFINE USER` and give it that one instead.",
  ],
  faqs: [
    {
      q: "Is self-hosted SurrealDB free?",
      a: "Yes, for almost every use. SurrealDB is source-available under the Business Source License 1.1: you can run it for your own apps and products at no cost, with no limits on data or queries. What the license rules out is offering SurrealDB to others as a database service, where third parties create and manage their own schemas or tables. The code becomes Apache 2.0 on the license's change date, 1 January 2030 for the current one.",
    },
    {
      q: "Who can reach my SurrealDB?",
      a: "Anyone can reach its address, but every query needs a signed-in user, or SurrealDB refuses it. The root user can do everything, so pick a long password and give apps their own users with `DEFINE USER … ON DATABASE`, which can reach only their database. Apps in your project connect over the private network on port 8000.",
    },
    {
      q: "Why isn't the Ployz login in front of SurrealDB?",
      a: "SurrealDB's clients, such as Studio and the SDKs, sign in with SurrealDB's own users, and they aren't browsers that could pass a Ployz sign-in page. The Ployz login would block every one of them.",
    },
    {
      q: "How does my app connect?",
      a: "Give your app the WebSocket URL `${{ surrealdb.SURREAL_URL }}` (`ws://<private address>:8000/rpc`), the username `${{ surrealdb.SURREAL_USER }}` and the password `${{ surrealdb.SURREAL_PASS }}`, under whatever names it reads, plus a namespace and database such as `main`. SDKs that use HTTP take `http://<private address>:8000` instead. From outside your servers, use `wss://<your address>/rpc` or `https://<your address>`.",
    },
    {
      q: "Can I use it from a browser or mobile app directly?",
      a: "Yes, that's one of SurrealDB's strengths. Define a record access method with `DEFINE ACCESS … TYPE RECORD` and table permissions, and your front end signs its users up and in against the public `wss://` address, each seeing only the records the permissions allow. Never ship the root password in an app.",
    },
    {
      q: "How do I change the root password?",
      a: "Run `ALTER USER root PASSWORD '<new password>';` in Studio, signed in as root. SurrealDB creates the root user from the install password only on its first start, so changing `SURREAL_PASS` in the dashboard changes nothing in SurrealDB on its own. After you change it in SurrealDB, set the same value in `SURREAL_PASS` and deploy, so apps that read `${{ surrealdb.SURREAL_PASS }}` keep connecting.",
    },
    {
      q: "Do my data survive a restart?",
      a: "Yes. SurrealDB writes to SurrealKV, its on-disk engine, on the `surrealdb-data` volume (10 GB), and syncs every commit before answering. A redeploy restarts it on the same data.",
    },
    {
      q: "How do I back it up?",
      a: "Ployz snapshots the volume every hour and before each deploy, on the same Server. For a copy you keep elsewhere, export the database from Studio, or with `surreal export` from your computer against `https://<your address>`, which writes a SurrealQL file that `surreal import` loads back.",
    },
    {
      q: "Which version does it run?",
      a: "SurrealDB 4.1, the newest release line, and its patch releases on every deploy. SurrealDB 4 needs Studio rather than the older Surrealist, and SDKs from late 2026 on, such as the JavaScript SDK 2.1 or newer. Data written by a newer SurrealDB can't be read by an older one.",
    },
  ],
  license: "BUSL-1.1",
  licenseNote: "SurrealDB is source-available under the Business Source License 1.1: free to use, except to offer it to third parties as a database service in which they create and manage their own schemas or tables. It becomes Apache-2.0 on 1 January 2030.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 80,
    services: {
      surrealdb: 80,
    },
    diskMb: 1,
  },
  pairsWith: [
    "open-notebook",
    "postgres",
    "neo4j",
    "qdrant",
  ],
};
