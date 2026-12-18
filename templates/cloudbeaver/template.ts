import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

/**
 * CloudBeaver signs people in from the Ployz user header through its `reverseProxy` provider, with its local login and
 * anonymous access off. `runtime.conf` is the server's settings file, written into the workspace only on the first
 * start so changes made in CloudBeaver's Administration survive. Each `DATABASE_URL_<NAME>` variable becomes a shared
 * connection in `data-sources-ployz.json`, rewritten at each start, whose user and password CloudBeaver reads from
 * the environment, so a database's Sealed password is never typed in or saved to the volume.
 */
const app = service("cloudbeaver", {
  image: "dbeaver/cloudbeaver:26.3",
  template: { id: "cloudbeaver", version },
  replaceEntrypoint: true,
  startCommand: ["bash", "/etc/cloudbeaver-ployz/start.sh"],
  healthcheck: { path: "/status", timeoutSeconds: 180 },
  public: { port: 8978, login: { userHeader: "X-Cloudbeaver-User" } },
});

export default template({
  id: "cloudbeaver",
  version,
  requires: ["login"],
  appVersion: "26.3",
  name: "CloudBeaver",
  description: "DBeaver's web database manager: an SQL editor, data viewer and data export for PostgreSQL, MySQL and MariaDB, behind your Ployz login.",
  category: "development",
  icon: "cloudbeaver",
  services: [app],
  volumes: [volume("cloudbeaver-data", [{ service: "cloudbeaver", path: "/opt/cloudbeaver/workspace" }], { sizeGb: 2 })],
  configs: [
    config(
      "settings",
      [
        { name: "runtime.conf", content: file("runtime.conf") },
        { name: "start.sh", content: file("start.sh") },
      ],
      [{ service: "cloudbeaver", path: "/etc/cloudbeaver-ployz" }],
    ),
  ],
  groups: [group("CloudBeaver", ["cloudbeaver"])],
});

export const meta: TemplateMeta = {
  tags: ["cloudbeaver", "dbeaver", "database manager", "sql editor", "postgres", "postgresql", "mysql", "mariadb", "web ide"],
  website: "https://dbeaver.com/cloudbeaver/",
  repository: "https://github.com/dbeaver/cloudbeaver",
  docs: "https://dbeaver.com/docs/cloudbeaver/",
  author: "getployz",
  primaryKeyword: "cloudbeaver docker",
  secondaryKeywords: ["cloudbeaver docker compose", "self host cloudbeaver", "dbeaver web", "web sql client", "web database manager", "deploy cloudbeaver"],
  title: "Self-host CloudBeaver with Docker, behind your Ployz login",
  summary: "Run CloudBeaver, DBeaver's web database manager, behind your Ployz login, and query your PostgreSQL, MySQL and MariaDB databases from a browser.",
  about:
    "CloudBeaver is the web edition of DBeaver, the popular desktop SQL client. It gives you a database navigator, an SQL editor with autocompletion and saved scripts, a spreadsheet-style data editor with filters, and export to CSV, JSON or Excel, all in your browser.\n\nThis template runs CloudBeaver Community from its official Docker image. Your Ployz login replaces CloudBeaver's own: each member of your Ployz organization opens it already signed in by their email. Databases come in by reference: add a `DATABASE_URL_<NAME>` variable such as `${{ postgres.DATABASE_URL }}`, and that database appears in CloudBeaver's navigator, connected with its own user over your servers' private network, so it never needs a public port.",
  replaces: [
    { name: "DataGrip", url: "https://www.jetbrains.com/datagrip/buy/", price: "$109 a year for one user" },
    { name: "TablePlus", url: "https://tableplus.com/pricing", price: "$99 per device, one-time" },
  ],
  minServer: { memoryGb: 2, diskGb: 10 },
  monthlyCost: {
    usd: 7,
    note: "CloudBeaver is a Java server that needs about 1 GB of memory. On its own, a Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Add CloudBeaver to the environment that runs your database, from **Create** → **Template** on its canvas, and deploy.",
    "Hand CloudBeaver your database: on the cloudbeaver service's **Variables**, choose **New Variable**, enter `DATABASE_URL_POSTGRES` as the key and `${{ postgres.DATABASE_URL }}` as the value, then **Deploy** and **Confirm** that CloudBeaver may read the database's password. Use your database service's name in place of `postgres`, with `${{ mysql.MYSQL_URL }}` for a MySQL service or `${{ mariadb.MARIADB_URL }}` for a MariaDB one.",
    "Open the address shown on the cloudbeaver service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz. CloudBeaver opens already signed in as your Ployz email.",
    "Your database is under **Shared** in the navigator on the left. Select it, choose the **SQL** button in the top bar (**Open SQL Editor**), type `select version();` and press **Ctrl+Enter** to run it. Expand the connection to browse schemas and open a table's data.",
  ],
  faqs: [
    {
      q: "Is self-hosted CloudBeaver free?",
      a: "Yes. CloudBeaver Community is open source under the Apache License 2.0. DBeaver also sells CloudBeaver Enterprise and Team editions with more databases and features; this template runs Community. You pay only for the server.",
    },
    {
      q: "How do I sign in to CloudBeaver?",
      a: "With your Ployz account. CloudBeaver's address asks for your Ployz login, and CloudBeaver then signs you in by your email through its reverse proxy provider, creating your CloudBeaver user the first time. Its own login form and anonymous access are off, so there's no CloudBeaver password to set.",
    },
    {
      q: "Who can open my CloudBeaver?",
      a: "Members of your Ployz organization. Each gets their own CloudBeaver user, with their own SQL scripts, and joins the Admin team, so everyone can open every shared connection and use **Administration**. To let someone in, invite them to your Ployz organization. CloudBeaver trusts the user header Ployz sends; Ployz removes it from visitors' requests, but any service on your servers can reach CloudBeaver's private address and send it, so run only services you trust there.",
    },
    {
      q: "How do I connect CloudBeaver to my database?",
      a: "A database's generated password is sealed, so the dashboard never shows it and you couldn't type it into CloudBeaver. Hand it over by reference instead: put CloudBeaver in the same environment as the database, and add a variable to the cloudbeaver service named `DATABASE_URL_<NAME>` whose value is the database's URL, such as `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}`, `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` or `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}`. After a deploy, the database shows up as `<name>` in lower case under **Shared**. Names use capital letters, digits and underscores. Add one variable per database. URLs starting with `postgres://`, `postgresql://`, `mysql://` and `mariadb://` work.",
    },
    {
      q: "Can I add a connection from CloudBeaver itself?",
      a: "Yes. Choose **New Connection** in the top bar, pick the database and type its host, port, user and password. That suits a database outside your project, whose password you know. CloudBeaver keeps what you save in its workspace on the volume.",
    },
    {
      q: "Can I edit a connection made from a variable?",
      a: "Change the variable instead. CloudBeaver rebuilds those connections from the `DATABASE_URL_` variables at every start, so edits made in CloudBeaver to them don't last, and removing a variable removes its connection. The database's password is never saved to CloudBeaver's volume; it's read from the variable each time.",
    },
    {
      q: "Where does CloudBeaver keep its data?",
      a: "On the `cloudbeaver-data` volume, mounted at `/opt/cloudbeaver/workspace`: its users, settings, saved connections and each user's SQL scripts. The volume starts at 2 GB; grow it in the dashboard under the volume's **Settings** → **Storage limit**. Your databases' data stays in your databases.",
    },
    {
      q: "Does CloudBeaver send email?",
      a: "No. CloudBeaver Community has no email features, and with the Ployz login there are no CloudBeaver passwords to reset.",
    },
  ],
  pairsWith: ["postgres", "mysql", "pgadmin", "adminer", "mariadb"],
  license: "Apache-2.0",
  verified: "2026-12-18",
};
