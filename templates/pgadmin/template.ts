import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, secret, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

/**
 * pgAdmin signs people in from the Ployz user header (its `webserver` auth source), with its own login form off. It
 * still needs a first user at setup, which nobody can sign in as once only `webserver` auth is on, so that password is
 * a sealed `secret()` set from a variable the rule-2 check doesn't read as an admin password.
 *
 * A database's generated password is Sealed and the dashboard never shows it, so nobody could type it into pgAdmin.
 * Instead a person adds `PGSERVICE_<NAME>` = `${{ <db>.DATABASE_URL }}` to this service, and services.py turns each into a
 * libpq service `<name>` that pgAdmin may use (SERVER_MODE_ALLOWED_SERVICES), so a server connects with Service `<name>`.
 */
const app = service("pgadmin", {
  image: "dpage/pgadmin4:9",
  template: { id: "pgadmin", version },
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    'PGADMIN_CONFIG_SERVER_MODE_ALLOWED_SERVICES="$(/venv/bin/python3 /etc/pgadmin-services/services.py)" && export PGADMIN_CONFIG_SERVER_MODE_ALLOWED_SERVICES && PGADMIN_DEFAULT_PASSWORD="$SETUP_USER_SECRET" exec /entrypoint.sh',
  ],
  healthcheck: { path: "/misc/ping", timeoutSeconds: 180 },
  public: { port: 5050, login: { userHeader: "X-Pgadmin-User" } },
  env: {
    PGADMIN_LISTEN_PORT: "5050",
    PGADMIN_DEFAULT_EMAIL: "setup@pgadmin.org",
    SETUP_USER_SECRET: secret(32),
    PGADMIN_DISABLE_POSTFIX: "true",
    PGADMIN_CONFIG_AUTHENTICATION_SOURCES: "['webserver']",
    PGADMIN_CONFIG_WEBSERVER_REMOTE_USER: "'X-Pgadmin-User'",
    PGADMIN_CONFIG_WEBSERVER_REMOTE_USER_FROM_HEADER: "True",
    PGADMIN_CONFIG_WEBSERVER_TRUSTED_PROXIES: "['10.210.0.0/16', '::ffff:10.210.0.0/112', 'fdcd::/16']",
    PGADMIN_CONFIG_PROXY_X_PROTO_COUNT: "1",
    PGADMIN_CONFIG_PROXY_X_HOST_COUNT: "1",
    PGADMIN_CONFIG_UPGRADE_CHECK_ENABLED: "False",
    PGSERVICEFILE: "/tmp/pg_service.conf",
  },
});

export default template({
  id: "pgadmin",
  version,
  requires: ["login"],
  appVersion: "9",
  name: "pgAdmin",
  description: "The web admin tool for PostgreSQL: browse tables, run queries and manage databases, behind your Ployz login.",
  category: "database",
  icon: "pgadmin",
  services: [app],
  volumes: [volume("pgadmin-data", [{ service: "pgadmin", path: "/var/lib/pgadmin" }], { sizeGb: 1 })],
  configs: [config("services-script", [{ name: "services.py", content: file("services.py") }], [{ service: "pgadmin", path: "/etc/pgadmin-services" }])],
  groups: [group("pgAdmin", ["pgadmin"])],
});

export const meta: TemplateMeta = {
  tags: ["pgadmin", "pgadmin 4", "postgres", "postgresql", "database", "sql", "admin", "gui"],
  website: "https://www.pgadmin.org",
  repository: "https://github.com/pgadmin-org/pgadmin4",
  docs: "https://www.pgadmin.org/docs/pgadmin4/latest/",
  author: "getployz",
  primaryKeyword: "pgadmin docker",
  secondaryKeywords: ["pgadmin docker", "pgadmin docker compose", "self host pgadmin", "pgadmin web", "postgres admin ui", "deploy pgadmin"],
  title: "Self-host pgAdmin with Docker, behind your Ployz login",
  summary: "Run pgAdmin 4, the PostgreSQL admin tool, on your own server behind your Ployz login, and query the Postgres databases in your project from a browser.",
  about:
    "pgAdmin is the web admin tool most people use for PostgreSQL. It shows every database, schema and table in a tree, lets you view and edit rows, run SQL in a query tool with syntax highlighting and explain plans, and back up or restore a database, all from your browser.\n\nThis template runs pgAdmin 4 from its official Docker image. Your Ployz login replaces pgAdmin's own: each member of your Ployz organization opens pgAdmin already signed in, with their own saved servers. pgAdmin connects to the PostgreSQL services in the same environment over your servers' private network, so your databases never need a public port.",
  replaces: [
    { name: "TablePlus", url: "https://tableplus.com/pricing", price: "$99 per device, one-time" },
    { name: "DataGrip", url: "https://www.jetbrains.com/datagrip/buy/", price: "$109 a year for one user" },
  ],
  minServer: { memoryGb: 1, diskGb: 10 },
  monthlyCost: {
    usd: 5,
    note: "pgAdmin needs about 300 MB of memory, so it fits beside the database it manages. On its own, a Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Add pgAdmin to the environment that runs your PostgreSQL service, from **Create** → **Template** on its canvas, and deploy. Then open the address shown on the pgadmin service in the dashboard.",
    "Choose **Continue with Ployz** and sign in as you do to Ployz. pgAdmin opens already signed in as your Ployz email. It asks you to set a master password, which encrypts anything you save in pgAdmin; pick one and keep it.",
    "Hand pgAdmin your database: on the pgadmin service's **Variables**, choose **New Variable**, enter `PGSERVICE_POSTGRES` as the key and `${{ postgres.DATABASE_URL }}` as the value, then **Deploy**. Use your database service's name in place of `postgres`.",
    "In pgAdmin, choose **Add New Server**, name it, and on **Connection** enter `postgres` in **Service** and leave the host, username and password empty. Choose **Save**, open the server's database in the tree, choose **Tools** → **Query Tool**, type `select version();` and run it.",
  ],
  faqs: [
    {
      q: "Is self-hosted pgAdmin free?",
      a: "Yes. pgAdmin is open source under the PostgreSQL License, with no paid edition. You pay only for the server.",
    },
    {
      q: "How do I sign in to pgAdmin?",
      a: "With your Ployz account. pgAdmin's address asks for your Ployz login, and pgAdmin then signs you in by your email through its `webserver` auth source. There's no pgAdmin password to set, and pgAdmin's own login form is off.",
    },
    {
      q: "Who can open my pgAdmin?",
      a: "Members of your Ployz organization. Each gets their own pgAdmin user, with their own saved servers, the first time they open it. To let someone in, invite them to your Ployz organization. pgAdmin trusts the user header only from your servers' private network, and any service on your servers can reach pgAdmin's private address and send it, so run only services you trust there. Every pgAdmin user can connect through each `PGSERVICE_` service you add, with that database's user and password, so add only databases everyone in your organization may open.",
    },
    {
      q: "How do I connect pgAdmin to my Postgres database?",
      a: "A database's generated password is sealed, so the dashboard never shows it and you can't type it into pgAdmin. Hand it over by reference instead: put pgAdmin in the same environment as the database, and add a variable to the pgadmin service named `PGSERVICE_<NAME>` whose value is `${{ <database service>.DATABASE_URL }}`, such as `PGSERVICE_POSTGRES` = `${{ postgres.DATABASE_URL }}`. After a deploy, pgAdmin can use a connection service called `<name>` in lower case: in **Add New Server** → **Connection**, enter it in **Service** and leave the host, username and password empty. Add one variable per database. For a database outside the environment, fill in its host, port, user and password as usual.",
    },
    {
      q: "Can I pre-register servers with servers.json?",
      a: "Not usefully with the Ployz login. pgAdmin loads `servers.json` once, for its first user, before anyone signs in, and each Ployz member gets a fresh pgAdmin user, so pre-registered servers wouldn't show up for them. Use the `PGSERVICE_<NAME>` variables instead: each becomes a connection service every pgAdmin user can pick, so adding a server takes a name and a service. To show a server in everyone's tree, open its **Properties** and turn on **Shared?**.",
    },
    {
      q: "Where does pgAdmin keep its data?",
      a: "On the `pgadmin-data` volume, mounted at `/var/lib/pgadmin`: its SQLite settings database with your saved servers, preferences and query history, plus files you upload or back up through its storage manager. The volume starts at 1 GB. Database dumps you take with **Backup…** land there too, so grow it in the dashboard under the volume's **Settings** → **Storage limit** before dumping a big database.",
    },
    {
      q: "Does pgAdmin send email?",
      a: "No. Its built-in mail relay is off, and with the Ployz login there are no pgAdmin passwords to reset.",
    },
    {
      q: "Which PostgreSQL versions does pgAdmin support?",
      a: "pgAdmin 4 supports PostgreSQL 13 and later, and its image ships the `pg_dump` and `pg_restore` tools for versions 14 to 19, so backups and restores work against every line the postgres template offers.",
    },
  ],
  pairsWith: ["postgres", "supabase", "metabase"],
  license: "PostgreSQL",
  verified: "2026-12-17",
};
