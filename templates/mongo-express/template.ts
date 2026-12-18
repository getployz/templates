import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, service, template } from "../../src/helpers.ts";

const version = 1;
const settings = readFileSync(new URL("./files/config.js", import.meta.url), "utf8");

/**
 * mongo-express connects with one URL from its environment and guards itself with a basic-auth user, which would be a
 * second login. Its basic auth is off and the Ployz login gates it instead. A database's generated password is Sealed,
 * so `config.js` turns each `DATABASE_URL_<NAME>` variable holding a `mongodb://` URL into a connection, with admin
 * features on when the URL names no database, and serves a setup hint until there is one.
 */
const app = service("mongo-express", {
  image: "mongo-express:1.0",
  template: { id: "mongo-express", version },
  startCommand: ["sh", "-c", "cp /etc/mongo-express-ployz/config.js /app/config.js && exec node app"],
  healthcheck: { path: "/status", timeoutSeconds: 60 },
  public: {
    port: 8081,
    login: true,
    appAuthOff:
      "mongo-express's basic-auth user is off (ME_CONFIG_BASICAUTH=false) and it signs in to each database from its `DATABASE_URL_<NAME>` variable, so the Ployz login is what keeps it yours.",
  },
  env: {
    ME_CONFIG_BASICAUTH: "false",
    ME_CONFIG_SITE_SESSIONSECRET: hex(32),
    ME_CONFIG_SITE_COOKIESECRET: hex(32),
    VCAP_APP_HOST: "::",
  },
});

export default template({
  id: "mongo-express",
  version,
  requires: ["login"],
  appVersion: "1.0",
  name: "mongo-express",
  description: "A web admin for MongoDB: browse databases and collections, edit documents and run queries, behind your Ployz login.",
  category: "development",
  icon: "mongo-express",
  services: [app],
  configs: [config("settings", [{ name: "config.js", content: settings }], [{ service: "mongo-express", path: "/etc/mongo-express-ployz" }])],
  groups: [group("mongo-express", ["mongo-express"])],
});

export const meta: TemplateMeta = {
  tags: ["mongo-express", "mongodb", "mongo", "database admin", "nosql", "gui"],
  website: "https://github.com/mongo-express/mongo-express",
  repository: "https://github.com/mongo-express/mongo-express",
  docs: "https://github.com/mongo-express/mongo-express#readme",
  author: "getployz",
  primaryKeyword: "mongo-express docker",
  secondaryKeywords: ["mongo express docker compose", "self host mongo-express", "mongodb web ui", "mongodb admin gui", "mongodb gui docker", "deploy mongo-express"],
  title: "Self-host mongo-express with Docker, behind your Ployz login",
  summary: "Run mongo-express, the web admin for MongoDB, behind your Ployz login, and browse, edit and query your MongoDB databases from a browser.",
  about:
    "mongo-express is a lightweight web admin for MongoDB. It lists your databases and collections with their sizes, lets you browse, search and page through documents, edit them as JSON, add and delete documents, collections and databases, manage indexes, and import or export a collection.\n\nThis template runs mongo-express from its official Docker image behind your Ployz login. Instead of a basic-auth password and a single connection string, mongo-express opens straight into the databases you've handed it by reference: add a `DATABASE_URL_<NAME>` variable such as `${{ mongodb.MONGO_URL }}`, and that server's databases appear in mongo-express, signed in with its own user. Your MongoDB never needs a public port.",
  replaces: [
    { name: "Studio 3T Professional", url: "https://studio3t.com/buy/", price: "$499 a year for one user" },
  ],
  minServer: { memoryGb: 1, diskGb: 5 },
  monthlyCost: {
    usd: 0,
    note: "mongo-express needs about 80 MB of memory and no disk of its own, so it fits on the Server that runs your MongoDB at no extra cost.",
  },
  firstSteps: [
    "Add mongo-express to the environment that runs your MongoDB, from **Create** → **Template** on its canvas, and deploy.",
    "Hand mongo-express your database: on the mongo-express service's **Variables**, choose **New Variable**, enter `DATABASE_URL_MONGODB` as the key and `${{ mongodb.MONGO_URL }}` as the value, then **Deploy** and **Confirm** that mongo-express may read the database's password. Use your MongoDB service's name in place of `mongodb`.",
    "Open the address shown on the mongo-express service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz.",
    "mongo-express lists your server's databases. Type a name next to **Create Database** to make one, open it, create a collection, then choose **New Document** to add your first document.",
  ],
  faqs: [
    {
      q: "Is mongo-express free?",
      a: "Yes. mongo-express is open source under the MIT license, with no paid edition. You pay only for the server.",
    },
    {
      q: "How do I sign in to mongo-express?",
      a: "With your Ployz account. mongo-express's address asks for your Ployz login first. The template turns off mongo-express's own basic-auth password and signs in to each database you've handed it with that database's own user, so there's nothing else to type.",
    },
    {
      q: "Who can open my mongo-express?",
      a: "Members of your Ployz organization, and each of them can open every database you've added, with that database's own user. To let someone in, invite them to your Ployz organization. Add only databases everyone in your organization may open. The Ployz login guards mongo-express's address, but any service on your servers can reach mongo-express's private address and open those databases through it without a password, so run only services you trust there.",
    },
    {
      q: "How do I connect mongo-express to my database?",
      a: "A database's generated password is sealed, so the dashboard never shows it. Hand it over by reference instead: put mongo-express in the same environment as the database, and add a variable to the mongo-express service named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_MONGODB` = `${{ mongodb.MONGO_URL }}`. After a deploy, mongo-express connects to it. Add one variable per MongoDB server; with more than one, each database's name starts with the variable's `<name>` in lower case. A URL with your own host, user and password works too, for a MongoDB outside the environment.",
    },
    {
      q: "Can I limit mongo-express to one database?",
      a: "Yes. A URL with no database, like the mongodb template's `MONGO_URL`, shows every database on the server along with server stats. A URL that names one, such as `mongodb://user:password@host:27017/shop?authSource=admin`, shows only that database.",
    },
    {
      q: "Where does mongo-express keep its data?",
      a: "Nowhere: mongo-express has no volume. Your MongoDB holds the data, and your list of databases is the `DATABASE_URL_` variables. A redeploy keeps nothing to lose.",
    },
    {
      q: "Does mongo-express work with PostgreSQL or MySQL?",
      a: "No, mongo-express is for MongoDB only. For MySQL and MariaDB, use the phpMyAdmin or Adminer template; for PostgreSQL, Adminer or pgAdmin.",
    },
  ],
  pairsWith: ["mongodb", "phpmyadmin"],
  license: "MIT",
  verified: "2026-12-18",
};
