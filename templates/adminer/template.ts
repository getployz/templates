import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template } from "../../src/helpers.ts";

const version = 1;
const plugin = readFileSync(new URL("./files/ployz.php", import.meta.url), "utf8");

/**
 * Adminer has no accounts: its login form takes any database host, user and password, which in public makes it a way
 * into the private network. The Ployz login gates it, and the `ployz.php` plugin replaces the form with a list of the
 * databases a person handed it as `DATABASE_URL_<NAME>` variables, signing in with each URL's credentials, since a
 * database's generated password is Sealed and nobody could type it. Any other host is refused.
 */
const app = service("adminer", {
  image: "adminer:6",
  template: { id: "adminer", version },
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    "cp /etc/adminer-ployz/ployz.php plugins-enabled/000-ployz.php && exec entrypoint.sh docker-php-entrypoint php -S [::]:8080 -t /var/www/html",
  ],
  healthcheck: { path: "/", timeoutSeconds: 60 },
  public: {
    port: 8080,
    login: true,
    appAuthOff:
      "Adminer has no accounts of its own, and the template's plugin signs in to each database from its `DATABASE_URL_<NAME>` variable instead of a typed password, so the Ployz login is what keeps it yours.",
  },
  env: {
    PHP_CLI_SERVER_WORKERS: "4",
  },
});

export default template({
  id: "adminer",
  version,
  requires: ["login"],
  appVersion: "6",
  name: "Adminer",
  description: "A one-page database admin for PostgreSQL, MySQL and MariaDB: browse tables, edit rows and run SQL, behind your Ployz login.",
  category: "development",
  icon: "adminer",
  services: [app],
  configs: [config("plugin", [{ name: "ployz.php", content: plugin }], [{ service: "adminer", path: "/etc/adminer-ployz" }])],
  groups: [group("Adminer", ["adminer"])],
});

export const meta: TemplateMeta = {
  tags: ["adminer", "database admin", "phpmyadmin alternative", "postgres", "postgresql", "mysql", "mariadb", "sql", "gui"],
  website: "https://www.adminer.org",
  repository: "https://github.com/vrana/adminer",
  docs: "https://www.adminer.org/en/",
  author: "getployz",
  primaryKeyword: "adminer docker",
  secondaryKeywords: ["adminer docker compose", "self host adminer", "phpmyadmin alternative", "web database manager", "postgres web ui", "mysql web ui"],
  title: "Self-host Adminer with Docker, behind your Ployz login",
  summary: "Run Adminer, the one-file database manager, behind your Ployz login, and browse, edit and query your PostgreSQL, MySQL and MariaDB databases.",
  about:
    "Adminer is a database manager in a single PHP file, and a lighter alternative to phpMyAdmin that works with PostgreSQL as well as MySQL and MariaDB. It lists databases, tables and columns, lets you browse, search, edit and insert rows, change table structure, run SQL commands, and import or export a database as SQL or CSV.\n\nThis template runs Adminer from its official Docker image behind your Ployz login. Instead of a form asking for a host, user and password, Adminer shows a list of the databases you've handed it by reference: add a `DATABASE_URL_<NAME>` variable such as `${{ postgres.DATABASE_URL }}`, and that database appears in the list, signed in with its own user. Adminer can't reach any other host, and your databases never need a public port.",
  replaces: [
    { name: "TablePlus", url: "https://tableplus.com/pricing", price: "$99 per device, one-time" },
    { name: "Navicat Premium", url: "https://www.navicat.com/en/store/navicat-premium-plan", price: "$799 per user, one-time" },
  ],
  minServer: { memoryGb: 1, diskGb: 5 },
  monthlyCost: {
    usd: 0,
    note: "Adminer needs about 50 MB of memory and no disk of its own, so it fits on the Server that runs your database at no extra cost.",
  },
  firstSteps: [
    "Add Adminer to the environment that runs your database, from **Create** → **Template** on its canvas, and deploy.",
    "Hand Adminer your database: on the adminer service's **Variables**, choose **New Variable**, enter `DATABASE_URL_POSTGRES` as the key and `${{ postgres.DATABASE_URL }}` as the value, then **Deploy** and **Confirm** that Adminer may read the database's password. Use your database service's name in place of `postgres`, with `${{ mysql.MYSQL_URL }}` for a MySQL service or `${{ mariadb.MARIADB_URL }}` for a MariaDB one.",
    "Open the address shown on the adminer service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz.",
    "Adminer lists your database under **Database server**. Pick it and choose **Login**, then open a table to browse its rows, or choose **SQL command**, type `select version();` and choose **Execute**.",
  ],
  faqs: [
    {
      q: "Is Adminer free?",
      a: "Yes. Adminer is open source under the Apache License 2.0 or the GPL 2.0, at your choice, with no paid edition. You pay only for the server.",
    },
    {
      q: "How do I sign in to Adminer?",
      a: "With your Ployz account. Adminer's address asks for your Ployz login first. Adminer has no accounts of its own, and this template replaces its usual host, user and password form with a list of the databases you've handed it, so there's nothing else to type: pick a database and choose **Login**.",
    },
    {
      q: "Who can open my Adminer?",
      a: "Members of your Ployz organization, and each of them can open every database you've added, with that database's own user. To let someone in, invite them to your Ployz organization. Add only databases everyone in your organization may open. The Ployz login guards Adminer's address, but any service on your servers can reach Adminer's private address and open those databases through it without a password, so run only services you trust there.",
    },
    {
      q: "How do I connect Adminer to my database?",
      a: "A database's generated password is sealed, so the dashboard never shows it and you couldn't type it into Adminer. Hand it over by reference instead: put Adminer in the same environment as the database, and add a variable to the adminer service named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}`, `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` or `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}`. After a deploy, Adminer lists it as `<name>` in lower case. Add one variable per database. A URL with your own host, user and password works too, for a database outside the environment.",
    },
    {
      q: "Which databases does Adminer work with here?",
      a: "PostgreSQL, MySQL and MariaDB, from URLs starting with `postgres://`, `postgresql://`, `mysql://` or `mariadb://`. Adminer itself also supports SQLite, SQL Server and Oracle, but the template's list takes only PostgreSQL, MySQL and MariaDB URLs, and its image has no drivers for MongoDB or Redis.",
    },
    {
      q: "Can Adminer connect to any host I type?",
      a: "No. The template removes Adminer's host, user and password fields, and refuses any server that isn't one of your `DATABASE_URL_` variables, so nobody can use your Adminer to reach other services on your private network.",
    },
    {
      q: "Where does Adminer keep its data?",
      a: "Nowhere: Adminer has no volume. Your databases hold the data, and your saved list of databases is the `DATABASE_URL_` variables. A redeploy signs you out of Adminer, and signing back in takes one click.",
    },
    {
      q: "How does Adminer compare with pgAdmin and CloudBeaver?",
      a: "Adminer is the lightest: one PHP page with no setup that covers PostgreSQL, MySQL and MariaDB. pgAdmin goes deeper on PostgreSQL alone, with explain plans, backups and server dashboards. CloudBeaver is a full web IDE with an SQL editor, ER diagrams and data transfer across many databases, and it needs about 1 GB of memory.",
    },
  ],
  pairsWith: ["postgres", "mysql", "pgadmin", "cloudbeaver", "phpmyadmin", "mariadb"],
  license: "Apache-2.0 OR GPL-2.0-only",
  verified: "2026-12-18",
};
