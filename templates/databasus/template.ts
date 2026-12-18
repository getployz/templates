import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, inputRef, input, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const script = readFileSync(new URL("./files/start.sh", import.meta.url), "utf8");

/**
 * Databasus keeps its own accounts, settings and encryption key in an embedded PostgreSQL on its volume; pointing it at
 * an outside database still starts the embedded one, so the template doesn't. Ployz seals a database's password, so
 * nobody could type it into Databasus: start.sh turns each `DATABASE_URL_<NAME>` a person adds into a `databasus` role
 * on that database with the backup password they chose, a member of the URL's user that may create roles. In Databasus
 * they sign in as it, and Databasus makes its own read-only user from it, as it asks to.
 */
const app = service("databasus", {
  image: "databasus/databasus:v3.81.0",
  template: { id: "databasus", version },
  replaceEntrypoint: true,
  startCommand: ["bash", "/etc/databasus-ployz/start.sh"],
  healthcheck: { path: "/api/v1/system/health", timeoutSeconds: 180 },
  public: { port: 4005 },
  env: {
    DATABASUS_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    IS_DISABLE_ANONYMOUS_TELEMETRY: "true",
    BACKUP_USER_PASSWORD: inputRef("BACKUP_USER_PASSWORD"),
  },
});

export default template({
  id: "databasus",
  version,
  requires: [],
  appVersion: "3.81",
  name: "Databasus",
  description: "Scheduled backups of PostgreSQL, MySQL, MariaDB and MongoDB to S3, your server or other storage, with restores in a click.",
  category: "development",
  icon: "databasus",
  inputs: [
    input.secret("BACKUP_USER_PASSWORD", {
      label: "Backup password",
      hint: "Databasus signs in to the PostgreSQL databases you hand it as the user databasus with this password, so keep it. At least 12 characters; letters, digits and symbols are all fine. To change it later, delete `BACKUP_USER_PASSWORD` on the databasus service, add it again as a Sealed variable and deploy.",
      minLength: 12,
    }),
  ],
  services: [app],
  volumes: [volume("databasus-data", [{ service: "databasus", path: "/databasus-data" }], { sizeGb: 10 })],
  configs: [config("start", [{ name: "start.sh", content: script }], [{ service: "databasus", path: "/etc/databasus-ployz" }])],
  groups: [group("Databasus", ["databasus"])],
});

export const meta: TemplateMeta = {
  tags: ["databasus", "postgresus", "backup", "postgres backup", "pg_dump", "mysql backup", "mongodb backup", "s3"],
  website: "https://databasus.com",
  repository: "https://github.com/databasus/databasus",
  docs: "https://databasus.com/installation",
  author: "getployz",
  primaryKeyword: "postgres backup",
  secondaryKeywords: [
    "databasus",
    "postgresus",
    "postgresql backup to s3",
    "self hosted database backup",
    "pg_dump scheduler",
    "automated postgres backups",
  ],
  title: "Databasus: self-hosted PostgreSQL backups to S3, on a schedule",
  summary: "Run Databasus, the open-source backup tool for PostgreSQL, MySQL and MongoDB, on your own server. Scheduled, encrypted backups to S3 and restores in a click.",
  about:
    "Databasus, formerly Postgresus, is a web app that backs up your databases on a schedule. You add a database, pick when it runs (hourly, daily, weekly or a cron line), where the files go (S3 or any S3-compatible store such as RustFS or SeaweedFS, Cloudflare R2, Azure Blob Storage, FTP, SFTP or the server itself) and how long to keep them. Every backup is compressed and encrypted, failures can ping you on Slack, Discord, Telegram or email, and a restore puts a backup back into a database from the same page. It backs up PostgreSQL 12 to 19, MySQL, MariaDB and MongoDB, and also backs up its own settings so you can rebuild it on a new server.\n\nThis template runs Databasus from its official Docker image, with its settings and any backups you keep on the server on a volume. Databasus has its own accounts: the first person to open it creates the owner account. To back up a PostgreSQL database in the same project, you hand it the database's URL by reference, and the template gives Databasus a user on that database with a password you chose, since the dashboard never shows a database's own password.",
  replaces: [
    { name: "SimpleBackups Lite", url: "https://simplebackups.com/pricing", price: "$49 a month for 5 backups" },
  ],
  minServer: { memoryGb: 1, diskGb: 20 },
  monthlyCost: {
    usd: 7,
    note: "Databasus needs about 150 MB of memory at rest. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026; it fits beside the databases it backs up.",
  },
  firstSteps: [
    "Open the address shown on the databasus service in the dashboard, fill in your name, email and a password, and choose **Sign up**. The first account becomes the owner.",
    "Choose your language, then save the **master key** with **Copy** or **Download**: it decrypts your backups if the server is ever lost. Step through the intro and choose **Open Databasus**, then **Create workspace**.",
    "Hand Databasus a database in the same environment: on the databasus service's **Variables**, add `DATABASE_URL_POSTGRES` with the value `${{ postgres.DATABASE_URL }}`, using your database service's name in place of `postgres`, then **Deploy**. The databasus service's **Logs** then show the host, port and database name to use: search them for `can back up`.",
    "In Databasus choose **Add database** → **PostgreSQL** → **Logical**, enter that host, port and database, the username `databasus` and your backup password, and choose **Test connection** → **Continue** → **Yes, create read-only user**. Add a storage (an S3 bucket, or **Local storage** on the server), finish, and choose **Make backup right now**.",
  ],
  faqs: [
    {
      q: "Is Databasus free?",
      a: "Yes. Databasus is open source under the Apache License 2.0, with no paid edition and no limit on databases or backups. You pay only for the server and wherever you store the backups.",
    },
    {
      q: "How do I back up a Postgres database in my Ployz project?",
      a: "Ployz generates and seals your database's password, so the dashboard never shows it and you can't type it into Databasus. Hand the database over by reference instead: add a variable `DATABASE_URL_<NAME>` to the databasus service whose value is `${{ <database service>.DATABASE_URL }}`, such as `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}`, and deploy. Each time it starts, Databasus's service creates or updates a `databasus` user on each such database with the backup password you chose at install, and logs the host, port and database name to enter. Sign in to it from **Add database**, and let Databasus create its read-only backup user from it, as it offers. Add one variable per database.",
    },
    {
      q: "What can the databasus user do on my database?",
      a: "Use and own everything your database's own user owns, and create other users: it's a member of that user, so Databasus can create its read-only backup user and restore backups. Tables it restores belong to it. Databasus keeps only the read-only user's password for backups unless you skip that step. Anyone who knows the backup password and can reach the database on your private network can use it, so keep it as safe as a database password. Removing the `DATABASE_URL_<NAME>` variable stops the updates but leaves the user on the database.",
    },
    {
      q: "Can it back up MySQL, MariaDB or MongoDB?",
      a: "Yes, with a user whose password you know: Databasus asks for the host, port, username and password. The template creates the `databasus` user only on PostgreSQL databases, so for a MySQL, MariaDB or MongoDB service in your project, create a backup user with a password you choose from an admin tool such as Adminer or mongo-express, then add the database in Databasus with that user.",
    },
    {
      q: "Where do my backups go?",
      a: "Wherever you choose when you add a database: an S3 bucket (Amazon S3, Cloudflare R2, Backblaze B2 or your own RustFS or SeaweedFS), Azure Blob Storage, FTP, SFTP, a NAS, or **Local storage** on the databasus volume. Keep at least one copy off the server that runs the database, since local backups vanish with it. For a RustFS or SeaweedFS service in the same project, use its private address, such as `http://rustfs.internal:9000`, as the endpoint, with an access key you made in its console.",
    },
    {
      q: "How do I restore a backup?",
      a: "On the database's **Backups** tab, choose **Restore from backup** on a backup and enter the database to restore into. For a database in your project, use its host and database name, the username `databasus` and your backup password. Downloaded backups are standard `pg_dump` custom-format files, which `pg_restore` reads too.",
    },
    {
      q: "Who can open my Databasus?",
      a: "Anyone can reach its address, but only people with a Databasus account can sign in. The first person to sign up becomes the owner, and sign-up then closes, so sign up right after you deploy. To let someone in, open a workspace's **Settings**, choose **Add** under **Users**, pick **Invite** and send them the link it creates.",
    },
    {
      q: "What if I forget my Databasus password?",
      a: "The template doesn't set up email, so Databasus hides **Forgot password** and can't send reset codes, sign-in codes or alerts by email. Keep your password in a password manager. To turn email on, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM` to the databasus service, then deploy.",
    },
    {
      q: "Where does Databasus keep its own data?",
      a: "On the `databasus-data` volume, mounted at `/databasus-data`: its settings database, the key it encrypts your credentials and backups with, and backups kept in **Local storage**. The volume starts at 10 GB; grow it in its **Settings** before keeping big local backups. Databasus also backs itself up to your storages, so the master key you saved can rebuild it on a new server.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 110,
    services: {
      databasus: 110,
    },
    diskMb: 16,
  },
  pairsWith: ["postgres", "rustfs", "seaweedfs"],
};
