import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mariadb", "mysql", "mysql alternative", "sql", "database"],
  website: "https://mariadb.org",
  repository: "https://github.com/MariaDB/server",
  docs: "https://mariadb.com/docs/server",
  author: "getployz",
  primaryKeyword: "mariadb hosting",
  secondaryKeywords: [
    "host mariadb",
    "mariadb docker",
    "self hosted mariadb",
    "deploy mariadb",
    "mysql alternative",
  ],
  title: "Host MariaDB on your own server",
  summary: "Run MariaDB 12.3, 11.8, 11.4 or 10.11 LTS on a server you rent, with a generated password and connection variables for WordPress, Nextcloud and MySQL apps.",
  about: "MariaDB is the open-source relational database that started as a fork of MySQL, made by MySQL's original developers. It speaks the MySQL protocol and SQL, so WordPress, Nextcloud, Matomo, Laravel and most apps written for MySQL run on it unchanged.\n\nHosting it yourself suits you when your app already speaks MySQL or MariaDB and you'd rather keep the database next to it than pay for a managed one. This template runs MariaDB's newest long-term support line, 12.3, by default, or 11.8, 11.4 or 10.11 for an app that needs an older one, with a generated root password and its data on a volume. It has no public address, so only your own services can reach it.",
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. MariaDB idles at around 100 MB, so it shares that server with the apps that use it.",
  },
  firstSteps: [
    "In the app that uses it, add a variable such as `DATABASE_URL` with the value `${{ mariadb.MARIADB_URL }}`, then deploy the app. `MARIADBHOST`, `MARIADBPORT`, `MARIADBUSER`, `MARIADBPASSWORD` and `MARIADBDATABASE` are there too. Ployz starts the database first.",
    "To look inside it from your browser, add phpMyAdmin to the same environment from **Create** → **Template**. On the phpmyadmin service's **Variables**, choose **New Variable**, enter `DATABASE_URL_MARIADB` as the key and `${{ mariadb.MARIADB_URL }}` as the value, then **Deploy**, and **Confirm** if Ployz asks whether phpMyAdmin may read the database's password.",
    "Open phpMyAdmin's address, choose **Continue with Ployz**, and pick the `ployz` database in the tree on the left.",
    "Open the **SQL** tab, run `CREATE TABLE notes (id INT AUTO_INCREMENT PRIMARY KEY, body VARCHAR(200)); INSERT INTO notes (body) VALUES ('Hello from Ployz'); SELECT * FROM notes;` with **Go**, and the row comes back.",
  ],
  faqs: [
    {
      q: "Is self-hosted MariaDB free?",
      a: "Yes. MariaDB Community Server is open source under the GPL 2.0, with no limit on databases, connections or size, so you pay only for the server.",
    },
    {
      q: "How does my app connect to MariaDB?",
      a: "Give your app a variable whose value is `${{ mariadb.MARIADB_URL }}`, a `mysql://` URL with the root user and password that points at the database's private address, so the connection stays on your servers. For apps that take separate settings, use `${{ mariadb.MARIADBHOST }}`, `MARIADBPORT`, `MARIADBUSER`, `MARIADBPASSWORD` and `MARIADBDATABASE` the same way.",
    },
    {
      q: "Does it work with apps made for MySQL?",
      a: "Almost always. MariaDB speaks MySQL's protocol and SQL, so MySQL drivers and apps such as WordPress, Nextcloud, Matomo and Laravel connect to it with a `mysql://` URL. The two have drifted apart since MySQL 8, so an app that says it needs MySQL 8 or 9 specifically, and doesn't list MariaDB, may use features MariaDB lacks; check its docs or use the MySQL template.",
    },
    {
      q: "Can I reach the database from the internet or my laptop?",
      a: "Not from the internet: it has no public address, because MariaDB speaks its own protocol on port 3306, which Ployz doesn't route publicly. Your services reach it over the private network. To browse and query it, use the phpMyAdmin or Adminer template in the same environment. For a desktop tool such as DBeaver or HeidiSQL, turn on **Private access** with Tailscale in your organization's integrations and connect to the mariadb service's private address from your tailnet.",
    },
    {
      q: "What is the database called?",
      a: "It starts with a database named `ployz`, which MariaDB creates on its first start, and you connect as `root`. `MARIADBDATABASE` and `MARIADBUSER` hold both. Create more databases with `CREATE DATABASE`, and users for your apps with `CREATE USER` and `GRANT`, so each app needs only its own database.",
    },
    {
      q: "How do I back up MariaDB?",
      a: "Ployz snapshots the mariadb-data volume on the server before each deploy and hourly when it changes; to keep copies off the server, add your own S3 bucket under **Organization** → **Backups**. For a dump you can restore anywhere, open phpMyAdmin, pick the database and use **Export**, which saves it as an SQL file.",
    },
    {
      q: "Which version should I pick?",
      a: "Keep the default, 12.3, unless your app asks for an older one. All four are MariaDB's long-term support lines, and MariaDB fixes each until a published date: 12.3 until June 2029, 11.4 until May 2029, 11.8 until June 2028 and 10.11 until February 2028. MariaDB's short-lived rolling releases aren't offered.",
    },
    {
      q: "Can I move to another version of MariaDB later?",
      a: "To a newer one, yes: change the mariadb service's image to the newer line, such as `mariadb:12.3`, and deploy. The template sets `MARIADB_AUTO_UPGRADE`, so MariaDB upgrades its system tables on the first start of the new version, and Ployz snapshots the volume before the deploy. Never move back to an older line in place: it may not open data a newer one has written. Export a dump in phpMyAdmin, install the version you want next to it and import the dump there.",
    },
    {
      q: "Where does MariaDB keep my data?",
      a: "On the mariadb-data volume, mounted at `/var/lib/mysql`: every database, its indexes and logs. The volume starts at 5 GB; grow it in the dashboard under the volume's **Settings** → **Storage limit**.",
    },
  ],
  license: "GPL-2.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 101,
    services: {
      mariadb: 101,
    },
    diskMb: 5,
  },
  pairsWith: ["phpmyadmin", "adminer", "cloudbeaver", "matomo"],
};

import { mariadb, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("mariadb", (version) => {
  const db = mariadb("mariadb", { version });
  return template({
    id: "mariadb",
    version: 1,
    appVersion: version,
    name: "MariaDB",
    description: "The open-source MySQL-compatible database, for apps such as WordPress, Nextcloud and Matomo.",
    kind: "database",
    category: "database",
    icon: "mariadb",
    services: [db.service],
    volumes: db.volumes,
  });
});
