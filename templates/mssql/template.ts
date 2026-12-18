import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["sql server", "mssql", "microsoft sql server", "t-sql", "sql", "database"],
  website: "https://www.microsoft.com/sql-server",
  repository: "https://github.com/microsoft/mssql-docker",
  docs: "https://learn.microsoft.com/en-us/sql/linux/quickstart-install-connect-docker",
  author: "getployz",
  primaryKeyword: "sql server docker",
  secondaryKeywords: [
    "mssql docker",
    "self host sql server",
    "sql server express hosting",
    "sql server on linux",
    "deploy sql server",
  ],
  title: "Host Microsoft SQL Server on your own server",
  summary: "Run SQL Server 2025 or 2022 on Linux on a server you rent, as free Express or Developer edition, with connection variables for your .NET, Node and Go apps.",
  about: "Microsoft SQL Server is the relational database behind a great many .NET, Windows and line-of-business apps, queried with T-SQL.\n\nHosting it yourself suits you when your app already speaks SQL Server and you'd rather keep the database next to it than pay for a managed one. This template runs Microsoft's official SQL Server on Linux image, 2025 by default or 2022 for an app that needs it, with its data on a volume and the `sa` password you choose at install. It has no public address, so only your own services can reach it.\n\nSQL Server isn't open source. Express edition is free, also in production, within its limits (50 GB per database on 2025, 10 GB on 2022, one CPU socket or four cores, and about 1.4 GB of memory for data); Developer edition has every feature but is licensed only for development and testing. Standard and Enterprise need a license you've bought.",
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk, x86) is €5.99 a month before VAT, as listed on 8 December 2026. Express and Developer editions cost nothing; SQL Server needs an x86 (amd64) server and at least 2 GB of memory.",
  },
  firstSteps: [
    "In the app that uses it, add a variable such as `ConnectionStrings__Default` with the value `${{ mssql.MSSQL_CONNECTION_STRING }}`, then deploy the app. `MSSQLHOST`, `MSSQLPORT`, `MSSQLUSER`, `MSSQLPASSWORD` and `MSSQLDATABASE` are there too. Ployz starts the database first.",
    "To run queries from your browser, add CloudBeaver to the same environment from **Create** → **Template**, deploy it, open its address and choose **Continue with Ployz**.",
    "In CloudBeaver choose **Connection** → **New Connection** → **SQL Server**. For the host, take the **Private address** on the mssql service's **Settings** in the dashboard with `.internal` on the end, such as `mssql.internal`. The port is `1433`, the database `ployz`, the user `sa` and the password the one you chose at install. Choose **Test**, then **Create**.",
    "Choose **Open SQL Editor** in the top bar, type `CREATE TABLE notes (id int IDENTITY PRIMARY KEY, body nvarchar(200)); INSERT INTO notes (body) VALUES (N'Hello from Ployz'); SELECT * FROM notes;` and press **Alt+X** to run the whole script. The row comes back under **Result**.",
  ],
  faqs: [
    {
      q: "Is SQL Server free to self-host?",
      a: "Express and Developer editions are free. Express may run in production, within its limits: 50 GB per database on SQL Server 2025 (10 GB on 2022), the lesser of one CPU socket or four cores, and about 1.4 GB of memory for its buffer pool. Developer edition has every Enterprise feature but Microsoft licenses it only for development and testing, never production. Standard and EnterpriseCore are for when you've bought a SQL Server license. Picking an edition at install accepts Microsoft's license terms for it.",
    },
    {
      q: "Which edition should I pick?",
      a: "Express for a small production app or anything you're not sure about. Developer to build and test against every feature of SQL Server, such as a database bigger than Express allows. Standard or EnterpriseCore only with a license you own. To change edition later, change `MSSQL_PID` on the mssql service and deploy; SQL Server switches on its next start and keeps your data.",
    },
    {
      q: "Why does Express use only one CPU?",
      a: "Express is limited to one CPU socket or four cores, whichever is less, and many cloud servers show each virtual CPU as its own socket, so SQL Server's log says it's using one logical processor. That's Microsoft's licensing, not a Ployz setting. Developer, Standard and EnterpriseCore don't have the limit.",
    },
    {
      q: "How does my app connect to SQL Server?",
      a: "Give your app a variable whose value is `${{ mssql.MSSQL_CONNECTION_STRING }}`, an ADO.NET connection string that .NET, the Node.js `mssql` package and Go's `go-mssqldb` read as is. It points at the database's private address, signs in as `sa` and trusts SQL Server's own certificate, so the connection is encrypted and stays on your servers. For other drivers, build the connection from `MSSQLHOST`, `MSSQLPORT`, `MSSQLUSER`, `MSSQLPASSWORD` and `MSSQLDATABASE`.",
    },
    {
      q: "Can I reach SQL Server from the internet or my laptop?",
      a: "Not from the internet: it has no public address, because SQL Server speaks its own protocol on port 1433, which Ployz doesn't route publicly. Your services reach it over the private network. To use SQL Server Management Studio or another desktop tool, turn on **Private access** with Tailscale in your organization's integrations and connect to the mssql service's private address from your tailnet, or query it in your browser with the CloudBeaver template.",
    },
    {
      q: "What is the database called?",
      a: "It starts with a database named `ployz`, which SQL Server creates on its first start, and you connect as `sa`. Create more databases with `CREATE DATABASE`, and logins for your apps with `CREATE LOGIN` so they don't need `sa`.",
    },
    {
      q: "How do I change the sa password?",
      a: "Run `ALTER LOGIN sa WITH PASSWORD = 'new password'` while signed in as `sa`, then, on the mssql service's **Variables**, delete `MSSQL_SA_PASSWORD` and add it again as Sealed and Exported with the new password, and deploy. Apps that reference it get the new password when they deploy. Until that deploy, the health check still signs in with the old password, so the service shows as unhealthy. Changing only the variable doesn't change the password: SQL Server reads it only when it first creates its data.",
    },
    {
      q: "How much memory does SQL Server use?",
      a: "The template caps it at 2 GB with `MSSQL_MEMORY_LIMIT_MB`, so it doesn't take 80% of the server as it does by default. Express uses at most about 1.4 GB for data anyway. On Developer, Standard or EnterpriseCore, raise `MSSQL_MEMORY_LIMIT_MB` on the mssql service and deploy to give it more.",
    },
    {
      q: "Where does SQL Server keep my data?",
      a: "On the `mssql-data` volume, mounted at `/var/opt/mssql`: the system and user databases, their logs and SQL Server's error log. The volume starts at 5 GB; grow it in the dashboard under the volume's **Settings** → **Storage limit**.",
    },
    {
      q: "Can I move to another version of SQL Server later?",
      a: "Pick the version when you install; 2025 is the default. SQL Server upgrades a 2022 database in place when 2025 opens it, but never back, so an install on 2025 can't move to 2022. To move, back up the database with `BACKUP DATABASE`, install the version you want next to it and restore there.",
    },
    {
      q: "Does it run on ARM servers?",
      a: "No. Microsoft publishes the SQL Server on Linux image for x86 (amd64) only, so deploy it to an x86 server, not an ARM one such as Hetzner's CAX line.",
    },
  ],
  license: "LicenseRef-Microsoft-SQL-Server-EULA",
  licenseNote: "SQL Server is proprietary Microsoft software: Express edition is free to use in production within its size limits, Developer edition is free for development and testing only, and Standard and Enterprise need a paid license.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 358,
    services: {
      mssql: 358,
    },
    diskMb: 27,
  },
  pairsWith: ["cloudbeaver", "postgres", "mysql"],
};

import { input, inputRef, mssql, template, trackVariants } from "../../src/helpers.ts";

const allowed = "[A-Za-z0-9!*._~-]";
const classes = [
  ["[A-Z]", "[a-z]", "[0-9]"],
  ["[A-Z]", "[0-9]", "[a-z]"],
  ["[a-z]", "[A-Z]", "[0-9]"],
  ["[a-z]", "[0-9]", "[A-Z]"],
  ["[0-9]", "[A-Z]", "[a-z]"],
  ["[0-9]", "[a-z]", "[A-Z]"],
];
const strongPassword = `${allowed}*(?:${classes.map((order) => order.join(`${allowed}*`)).join("|")})${allowed}*`;

export default trackVariants("mssql", (version) => {
  const db = mssql("mssql", { version, edition: inputRef("EDITION"), password: inputRef("SA_PASSWORD"), sizeGb: 5 });
  return template({
    id: "mssql",
    version: 1,
    appVersion: version,
    name: "SQL Server",
    description: "Microsoft SQL Server on Linux, free as Express or Developer edition, for .NET and other apps that speak T-SQL.",
    kind: "database",
    category: "database",
    icon: "mssql",
    inputs: [
      input.secret("SA_PASSWORD", {
        label: "Password for the sa user",
        hint: "8 to 128 characters: letters, digits and ! * - . _ ~, with at least one capital letter, one small letter and one digit. You and your apps sign in as sa with it.",
        minLength: 8,
        maxLength: 128,
        pattern: strongPassword,
      }),
      input.select("EDITION", {
        label: "Edition",
        hint: "Express is free, also in production, up to 50 GB per database (10 GB on 2022). Developer has every feature but is for development and testing only. Standard and EnterpriseCore need a license you own. Deploying accepts Microsoft's license terms for the edition.",
        required: true,
        default: "Express",
        options: ["Express", "Developer", "Standard", "EnterpriseCore"],
      }),
    ],
    services: [db.service],
    volumes: db.volumes,
  });
});
