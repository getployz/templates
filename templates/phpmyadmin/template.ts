import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template } from "../../src/helpers.ts";

const version = 1;
const settings = readFileSync(new URL("./files/ployz.inc.php", import.meta.url), "utf8");

/**
 * phpMyAdmin's login form takes a MySQL user and password, and a database's generated password is Sealed, so nobody
 * could type it. The image includes every `/etc/phpmyadmin/conf.d/*.php`, and `ployz.inc.php` there turns each
 * `DATABASE_URL_<NAME>` variable into a server signed in with that URL's credentials (`auth_type` config), with
 * arbitrary servers off. phpMyAdmin then has no login of its own, so the Ployz login gates it.
 */
const app = service("phpmyadmin", {
  image: "phpmyadmin:5.2",
  template: { id: "phpmyadmin", version },
  healthcheck: { path: "/", timeoutSeconds: 60 },
  public: {
    port: 80,
    login: true,
    appAuthOff:
      "phpMyAdmin signs in to each database from its `DATABASE_URL_<NAME>` variable (auth_type config) instead of a typed user and password, so it has no login form and the Ployz login is what keeps it yours.",
  },
  env: {
    UPLOAD_LIMIT: "128M",
  },
});

export default template({
  id: "phpmyadmin",
  version,
  requires: ["login"],
  appVersion: "5.2",
  name: "phpMyAdmin",
  description: "The classic web admin for MySQL and MariaDB: browse tables, edit rows, run SQL and import or export databases, behind your Ployz login.",
  category: "development",
  icon: "phpmyadmin",
  services: [app],
  configs: [config("settings", [{ name: "ployz.inc.php", content: settings }], [{ service: "phpmyadmin", path: "/etc/phpmyadmin/conf.d" }])],
  groups: [group("phpMyAdmin", ["phpmyadmin"])],
});

export const meta: TemplateMeta = {
  tags: ["phpmyadmin", "mysql", "mariadb", "database admin", "sql", "gui", "php"],
  website: "https://www.phpmyadmin.net",
  repository: "https://github.com/phpmyadmin/phpmyadmin",
  docs: "https://docs.phpmyadmin.net/en/latest/",
  author: "getployz",
  primaryKeyword: "phpmyadmin docker",
  secondaryKeywords: ["phpmyadmin docker compose", "self host phpmyadmin", "mysql web ui", "mariadb web ui", "phpmyadmin mysql 8", "deploy phpmyadmin"],
  title: "Self-host phpMyAdmin with Docker, behind your Ployz login",
  summary: "Run phpMyAdmin, the web admin for MySQL and MariaDB, behind your Ployz login, and browse, edit, query, import and export your databases from a browser.",
  about:
    "phpMyAdmin is the web admin tool most people learn MySQL with. It lists every database and table in a tree, lets you browse, search, edit and insert rows, change table structure and indexes, run SQL with syntax highlighting, manage users and privileges, and import or export a database as SQL, CSV and other formats.\n\nThis template runs phpMyAdmin from its official Docker image behind your Ployz login. Instead of a form asking for a user and password, phpMyAdmin opens straight into the databases you've handed it by reference: add a `DATABASE_URL_<NAME>` variable such as `${{ mysql.MYSQL_URL }}`, and that database appears in phpMyAdmin's server list, signed in with its own user. phpMyAdmin can't reach any other server, and your databases never need a public port.",
  replaces: [
    { name: "TablePlus", url: "https://tableplus.com/pricing", price: "$99 per device, one-time" },
    { name: "Navicat for MySQL", url: "https://www.navicat.com/en/store/navicat-for-mysql-plan", price: "$419 per user, one-time" },
  ],
  minServer: { memoryGb: 1, diskGb: 5 },
  monthlyCost: {
    usd: 0,
    note: "phpMyAdmin needs about 100 MB of memory and no disk of its own, so it fits on the Server that runs your database at no extra cost.",
  },
  firstSteps: [
    "Add phpMyAdmin to the environment that runs your MySQL or MariaDB database, from **Create** → **Template** on its canvas, and deploy.",
    "Hand phpMyAdmin your database: on the phpmyadmin service's **Variables**, choose **New Variable**, enter `DATABASE_URL_MYSQL` as the key and `${{ mysql.MYSQL_URL }}` as the value, then **Deploy** and **Confirm** that phpMyAdmin may read the database's password. Use your database service's name in place of `mysql`, with `${{ mariadb.MARIADB_URL }}` for a MariaDB service.",
    "Open the address shown on the phpmyadmin service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz.",
    "phpMyAdmin opens signed in to your database. Pick a database in the tree on the left to browse its tables, or choose **SQL**, type `select version();` and choose **Go**.",
  ],
  faqs: [
    {
      q: "Is phpMyAdmin free?",
      a: "Yes. phpMyAdmin is open source under the GPL 2.0, with no paid edition. You pay only for the server.",
    },
    {
      q: "How do I sign in to phpMyAdmin?",
      a: "With your Ployz account. phpMyAdmin's address asks for your Ployz login first. This template replaces phpMyAdmin's usual user and password form: it signs in to each database you've handed it with that database's own user, so there's nothing else to type.",
    },
    {
      q: "Who can open my phpMyAdmin?",
      a: "Members of your Ployz organization, and each of them can open every database you've added, with that database's own user. To let someone in, invite them to your Ployz organization. Add only databases everyone in your organization may open. The Ployz login guards phpMyAdmin's address, but any service on your servers can reach phpMyAdmin's private address and open those databases through it without a password, so run only services you trust there.",
    },
    {
      q: "How do I connect phpMyAdmin to my database?",
      a: "A database's generated password is sealed, so the dashboard never shows it and you couldn't type it into phpMyAdmin. Hand it over by reference instead: put phpMyAdmin in the same environment as the database, and add a variable to the phpmyadmin service named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` or `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}`. After a deploy, phpMyAdmin lists it as `<name>` in lower case. Add one variable per database server. A URL with your own host, user and password works too, for a database outside the environment.",
    },
    {
      q: "Which databases does phpMyAdmin work with?",
      a: "MySQL and MariaDB, from URLs starting with `mysql://` or `mariadb://`. For PostgreSQL, use the Adminer or pgAdmin template; for MongoDB, use mongo-express.",
    },
    {
      q: "Can phpMyAdmin connect to any server I type?",
      a: "No. The template turns off phpMyAdmin's arbitrary server login and lists only your `DATABASE_URL_` variables, so nobody can use your phpMyAdmin to reach other services on your private network.",
    },
    {
      q: "How big a file can I import?",
      a: "Up to 128 MB per upload. For a bigger dump, compress it first: phpMyAdmin imports gzip, bzip2 and zip files.",
    },
    {
      q: "Where does phpMyAdmin keep its data?",
      a: "Nowhere: phpMyAdmin has no volume. Your databases hold the data, and your list of databases is the `DATABASE_URL_` variables. Settings you change in phpMyAdmin's own **Settings** last for the browser session unless you save them to your browser's storage there, since the template doesn't create phpMyAdmin's configuration storage tables in your database.",
    },
    {
      q: "How does phpMyAdmin compare with Adminer?",
      a: "phpMyAdmin goes deeper on MySQL and MariaDB, with user and privilege management, server status pages, a visual designer and more import and export formats. Adminer is a single lighter page that also covers PostgreSQL.",
    },
  ],
  pairsWith: ["mysql", "adminer", "mongo-express", "mariadb"],
  license: "GPL-2.0-only",
  verified: "2026-12-18",
};
