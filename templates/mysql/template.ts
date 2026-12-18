import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mysql", "sql", "database"],
  website: "https://www.mysql.com",
  repository: "https://github.com/mysql/mysql-server",
  docs: "https://dev.mysql.com/doc/",
  author: "getployz",
  primaryKeyword: "mysql hosting",
  secondaryKeywords: [
    "host mysql",
    "mysql docker",
    "self hosted mysql",
    "deploy mysql",
  ],
  title: "Host MySQL on your own server",
  summary: "Run MySQL 9.7 LTS or 8.4 LTS on a server you rent, with a generated password and connection variables for apps like WordPress, Ghost and Laravel.",
  about: "MySQL is a relational database used by WordPress, Ghost, Laravel and many other apps.\n\nHosting it yourself suits you when your app already speaks MySQL and you'd rather keep the database next to it than pay for a managed one. This template runs MySQL 9.7 LTS by default, or 8.4 LTS for an app that needs MySQL 8, with a generated password and its data on a volume. It has no public address, so only your own services can reach it.",
  replaces: [
    {
      name: "DigitalOcean Managed MySQL",
      url: "https://www.digitalocean.com/pricing/managed-databases",
      price: "$15.15 a month for 1 GiB memory",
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
    "In the app that uses it, add a variable such as `MYSQL_URL` with the value `${{ mysql.MYSQL_URL }}`. `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` and `MYSQLDATABASE` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts the database first.",
    "To reach it from your laptop, run `ployz service port-forward mysql 3306:3306`.",
  ],
  faqs: [
    {
      q: "How does my app connect to MySQL?",
      a: "Give your app a variable whose value is `${{ mysql.MYSQL_URL }}`. It points at the database's private address, so the connection stays on your servers.",
    },
    {
      q: "Can I reach the database from the internet?",
      a: "No. It has no public address. Your services reach it over the private network, and you reach it from your laptop with `ployz service port-forward`.",
    },
    {
      q: "How do I back up MySQL?",
      a: "Dump it with `mysqldump` through `ployz exec` and keep the file off your servers. [Back up a database](/docs/services/databases#back-up-a-database) has the command.",
    },
    {
      q: "What is the database called?",
      a: "It starts with a database named `ployz`, and you connect as `root`. `MYSQLDATABASE` and `MYSQLUSER` hold both.",
    },
    {
      q: "Can I move to another version of MySQL later?",
      a: "Pick the version when you install; the newest one is the default. Changing the version of a running database isn't a setting you flip: MySQL upgrades data in place only to a newer version, and never back, so an install on 9.7 can't move to 8.4 in place. Dump the data, install the version you want next to it, and restore the dump there; a dump from a newer version restores into an older one only if it uses nothing the older one lacks.",
    },
  ],
  license: "GPL-2.0-only",
  verified: "2026-12-16",
  pairsWith: [
    "ghost",
    "grafana",
    "redis",
    "phpmyadmin",
  ],
};

import { mysql, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("mysql", (version) => {
  const db = mysql("mysql", { version });
  return template({
    id: "mysql",
    version: 6,
    appVersion: version,
    name: "MySQL",
    description: "A relational database for apps such as Ghost, WordPress and Laravel.",
    kind: "database",
    category: "database",
    icon: "mysql",
    services: [db.service],
    volumes: db.volumes,
  });
});
