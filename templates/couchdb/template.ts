import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["couchdb", "apache couchdb", "document database", "nosql", "json", "pouchdb", "sync", "database"],
  website: "https://couchdb.apache.org",
  repository: "https://github.com/apache/couchdb",
  docs: "https://docs.couchdb.org/en/stable/",
  author: "getployz",
  primaryKeyword: "couchdb self hosted",
  secondaryKeywords: [
    "self host couchdb",
    "couchdb docker",
    "couchdb hosting",
    "pouchdb sync server",
    "apache couchdb server",
  ],
  title: "Self-host Apache CouchDB on your own server",
  summary: "Run Apache CouchDB, the JSON document database that syncs, on a server you rent, with its Fauxton admin UI and HTTPS API on one address.",
  about: "Apache CouchDB is a document database you talk to over HTTP. It stores JSON documents, indexes them with Mango queries and map/reduce views, and replicates: any two CouchDB databases, or a CouchDB and a PouchDB in a browser or phone, can sync both ways and keep working offline in between. That makes it a common backend for offline-first apps, Obsidian LiveSync and other note and sync tools.\n\nThis template runs a single CouchDB node with its data on a volume, and serves its HTTP API and the Fauxton admin UI on an https address. You choose the admin password at install; every database is closed to everyone else until you open it, and settings you change in Fauxton are kept on the volume.",
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. CouchDB idles at a few hundred MB, so it shares that server with other apps.",
  },
  firstSteps: [
    "Your CouchDB address is on the **couchdb** service in the dashboard. Open it with `/_utils/` on the end, such as `https://your-address/_utils/`, to reach Fauxton, CouchDB's admin UI.",
    "Sign in as `admin` with the password you chose at install.",
    "Choose **Create Database**, name it `notes`, keep it **Non-partitioned** and choose **Create**. In the new database, choose **Create Document**, add a field after the `_id` line such as `\"title\": \"Hello\"` and choose **Create Document** again to save it.",
    "In the app that uses it, add a variable such as `COUCHDB_URL` with `${{ couchdb.COUCHDB_URL }}`, then deploy it. Apps and devices outside your project, such as PouchDB or Obsidian LiveSync, use the https address on port 443 with a CouchDB user.",
  ],
  faqs: [
    {
      q: "Is self-hosted CouchDB free?",
      a: "Yes. Apache CouchDB is open source under the Apache 2.0 license, with no limit on databases, documents or replications, so you pay only for the server.",
    },
    {
      q: "Who can reach my CouchDB?",
      a: "Anyone can reach its address, but CouchDB's own login guards the data: every new database is open only to the admin until you add members on its **Permissions** page in Fauxton, and server settings need the admin. Without a password, CouchDB answers only its welcome message, `/_up` and the sign-in. There's no Ployz login in front of it, because apps, PouchDB and sync plugins sign in with CouchDB users and would be blocked by a sign-in page.",
    },
    {
      q: "How do I give an app or a device its own user?",
      a: "Don't hand out the admin password. In Fauxton, open the `_users` database and create a document with `\"_id\": \"org.couchdb.user:alice\"`, `\"name\": \"alice\"`, `\"type\": \"user\"`, `\"roles\": []` and `\"password\": \"…\"`; CouchDB hashes the password when it saves it. Then add `alice` as a member on the **Permissions** page of each database she should use.",
    },
    {
      q: "How do I sync PouchDB or Obsidian LiveSync with it?",
      a: "Point them at `https://your-address/<database>` with a CouchDB user and password. A web page on another domain also needs CORS: in Fauxton, open **Configuration** → **CORS**, choose **Enable CORS** and add your page's origin. Ployz serves CouchDB over https on port 443, so use port 443 in the plugin's settings, not 5984.",
    },
    {
      q: "How do I change the admin password?",
      a: "In Fauxton, open **Your Account** → **Change Password**, enter the new password twice and choose **Change**. CouchDB keeps it on the volume, and from then on it wins over the password chosen at install. Then tell your apps: on the couchdb service's **Variables**, delete `COUCHDB_PASSWORD`, add it again as Sealed and Exported with the new password, and deploy. Apps that reference `${{ couchdb.COUCHDB_PASSWORD }}` or `COUCHDB_URL` get it when they deploy. Changing only the variable doesn't change the password: CouchDB keeps the admin password in `settings.ini` on the volume from its first start.",
    },
    {
      q: "Do settings I change in Fauxton survive a redeploy?",
      a: "Yes. The template has CouchDB write configuration changes, such as CORS, admin passwords and log level, to `settings.ini` on the couchdb-data volume, so they stay across restarts and redeploys.",
    },
    {
      q: "Can I replicate with another CouchDB?",
      a: "Yes. In Fauxton choose **Replication**, give the source and target databases with their URLs and credentials, and tick **Make this replication continuous** to keep them in sync. Replication works in both directions with any CouchDB 2 or 3, Cloudant or PouchDB.",
    },
    {
      q: "Where does CouchDB keep my data?",
      a: "On the couchdb-data volume, mounted at `/opt/couchdb/data`: every database, its indexes and the settings you change in Fauxton. The volume starts at 5 GB; grow it in the dashboard under the volume's **Settings** → **Storage limit**. CouchDB keeps old revisions until it compacts a database, which it does on its own.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 81,
    services: {
      couchdb: 81,
    },
    diskMb: 1,
  },
  pairsWith: ["n8n", "node-red"],
};

import { config, group, hex, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const settings = `[couchdb]
single_node = true

[cluster]
n = 1
`;

const couchdb = service("couchdb", {
  image: "couchdb:3",
  template: { id: "couchdb", version },
  startCommand: ["sh", "-c", "touch /opt/couchdb/data/settings.ini && exec /docker-entrypoint.sh /opt/couchdb/bin/couchdb"],
  healthcheck: { path: "/_up", port: 5984, timeoutSeconds: 120 },
  public: { port: 5984 },
  env: {
    COUCHDB_INI_FILES:
      "/opt/couchdb/etc/default.ini /opt/couchdb/etc/default.d /etc/couchdb-ployz /opt/couchdb/etc/local.ini /opt/couchdb/etc/local.d /opt/couchdb/data/settings.ini",
    COUCHDB_SECRET: hex(32),
    COUCHDB_USER: { value: "admin", exported: true },
    COUCHDB_PASSWORD: { value: inputRef("PASSWORD"), exported: true },
    COUCHDB_URL: { value: "http://${{ COUCHDB_USER }}:${{ COUCHDB_PASSWORD }}@${{ PLOYZ_PRIVATE_DOMAIN }}:5984", exported: true },
  },
});

export default template({
  id: "couchdb",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3",
  name: "CouchDB",
  description: "Apache CouchDB, the JSON document database that syncs, with its Fauxton admin UI and HTTP API on one https address.",
  kind: "database",
  category: "database",
  icon: "couchdb",
  inputs: [
    input.secret("PASSWORD", {
      label: "Password for the admin user",
      hint: "At least 12 characters: letters, digits and ! * - . _ ~. You sign in to Fauxton as admin with it, and your apps use it through COUCHDB_URL.",
      minLength: 12,
      maxLength: 128,
      pattern: "[A-Za-z0-9!*._~-]+",
    }),
  ],
  services: [couchdb],
  volumes: [volume("couchdb-data", [{ service: "couchdb", path: "/opt/couchdb/data" }])],
  configs: [config("settings", [{ name: "ployz.ini", content: settings }], [{ service: "couchdb", path: "/etc/couchdb-ployz" }])],
  groups: [group("CouchDB", ["couchdb"])],
});
