import { group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "grist" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "grist-docs" });

/**
 * Grist keeps every document in S3 and refuses to start on a bucket without versioning, which it reads snapshots
 * from. This turns versioning on with the image's own S3 client before each deploy.
 */
const versionBucket = [
  'const { Client } = require("minio");',
  "const e = process.env, b = e.GRIST_DOCS_S3_BUCKET;",
  "const s3 = new Client({ endPoint: e.GRIST_DOCS_S3_ENDPOINT, port: Number(e.GRIST_DOCS_S3_PORT), useSSL: false, accessKey: e.GRIST_DOCS_S3_ACCESS_KEY, secretKey: e.GRIST_DOCS_S3_SECRET_KEY, region: e.GRIST_DOCS_S3_BUCKET_REGION });",
  "(async () => {",
  "  if (!(await s3.bucketExists(b))) await s3.makeBucket(b, e.GRIST_DOCS_S3_BUCKET_REGION);",
  '  await s3.setBucketVersioning(b, { Status: "Enabled" });',
  "})().catch((err) => { console.error(err); process.exit(1); });",
].join("\n");

const app = service("grist", {
  image: "gristlabs/grist-oss:1.7",
  template: { id: "grist", version },
  preDeployCommand: ["node", "-e", versionBucket],
  healthcheck: { path: "/status", timeoutSeconds: 180 },
  public: { port: 8484, login: { userHeader: "X-Grist-User", open: ["/", "/status", "/api/*"] } },
  env: {
    APP_HOME_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APP_HOME_INTERNAL_URL: "http://localhost:8484",
    GRIST_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    GRIST_IN_SERVICE: "true",
    GRIST_FORCE_LOGIN: "true",
    GRIST_FORWARD_AUTH_HEADER: "X-Grist-User",
    GRIST_FORWARD_AUTH_LOGOUT_PATH: "/.ployz/logout",
    GRIST_SESSION_SECRET: hex(32),
    GRIST_BOOT_KEY: hex(24),
    GRIST_SANDBOX_FLAVOR: "gvisor",
    TYPEORM_TYPE: "postgres",
    TYPEORM_HOST: db.env.PGHOST,
    TYPEORM_PORT: db.env.PGPORT,
    TYPEORM_USERNAME: db.env.PGUSER,
    TYPEORM_PASSWORD: db.env.PGPASSWORD,
    TYPEORM_DATABASE: db.env.PGDATABASE,
    REDIS_URL: cache.env.REDIS_URL,
    GRIST_DOCS_S3_BUCKET: "grist-docs",
    GRIST_DOCS_S3_BUCKET_REGION: s3.env.S3_REGION,
    GRIST_DOCS_S3_ENDPOINT: ref("s3", "PLOYZ_PRIVATE_DOMAIN"),
    GRIST_DOCS_S3_PORT: "8333",
    GRIST_DOCS_S3_USE_SSL: "false",
    GRIST_DOCS_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    GRIST_DOCS_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    GRIST_EXTERNAL_ATTACHMENTS_MODE: "snapshots",
  },
});

export default template({
  id: "grist",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.7",
  name: "Grist",
  description: "A spreadsheet-database with typed columns, Python formulas, linked views and a REST API, behind your Ployz login, on PostgreSQL, Redis and S3.",
  category: "productivity",
  icon: "grist",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email you sign in to Ployz with. Grist makes that account its installation admin.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Grist", ["grist", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["grist", "spreadsheet", "database", "airtable-alternative", "no-code", "python", "postgres", "redis", "s3"],
  website: "https://www.getgrist.com",
  repository: "https://github.com/gristlabs/grist-core",
  docs: "https://support.getgrist.com/self-managed/",
  author: "getployz",
  primaryKeyword: "grist self hosted",
  secondaryKeywords: [
    "self host grist",
    "grist docker",
    "grist core",
    "airtable alternative self hosted",
    "spreadsheet database self hosted",
  ],
  title: "Self-host Grist, the spreadsheet-database, behind your Ployz login",
  summary: "Run Grist Community on PostgreSQL, Redis and S3 on a server you rent: relational spreadsheets with Python formulas and a REST API, behind your Ployz login.",
  about: "Grist is a spreadsheet that is also a relational database. Each column has a type, tables reference each other, formulas are Python and apply to the whole column, and one document can lay out tables, cards, charts and forms side by side, linked so that picking a row filters the rest. Access rules decide who sees which tables, columns and rows, and every document has a REST API.\n\nThis template runs **Grist Community** from Grist Labs' open-source `grist-oss` image. People sign in through the Ployz login, and Grist makes an account for each email it sees, so there are no Grist passwords to manage. Documents are kept in an S3 store with every version, the user list in PostgreSQL and sessions in Redis, so the grist service keeps nothing on disk. Formulas run in Grist's gVisor sandbox.",
  replaces: [
    {
      name: "Grist Pro",
      url: "https://www.getgrist.com/pricing/",
      price: "$8 per user a month, billed annually",
    },
    {
      name: "Airtable Team",
      url: "https://airtable.com/pricing",
      price: "$20 per seat a month, billed annually",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 25,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "When you install, enter the email you sign in to Ployz with as the admin email. Grist makes that account its installation admin.",
    "Open your Grist address, shown on the grist service in the Ployz dashboard, once the deploy finishes. Choose **Continue with Ployz** and sign in with your passkey. Grist opens on your personal site, signed in with your Ployz email.",
    "Choose **Add new** → **Create empty document**. Type numbers into column B of Table1, then type `=$B * 2` into a cell of column C: Grist turns column C into a formula column that fills every row.",
    "To share the document, choose the share icon at the top → **Manage users**, add a teammate's email and pick a role. They sign in through the Ployz login with that email, so they must be a member of your Ployz organization.",
    "To use the API, choose your avatar → **Account settings** → **Developer** → **Create**, and call `GET https://<your address>/api/docs/<document id>/tables/Table1/records` with the header `Authorization: Bearer <key>`. The document id is the part of the document's address between `/o/docs/` and the next `/`.",
  ],
  faqs: [
    {
      q: "Who can open my Grist?",
      a: "Only members of your Ployz organization. Grist sits behind the Ployz login, and Grist signs each member in with their Ployz email, making an account for it the first time. The admin email from the install is the installation admin, which opens Grist's **Admin Panel**. Paths under `/api/` stay open so scripts can call the API with a Grist API key. Grist also accepts its own sign-in session there, which lasts 90 days; without a key or a session, Grist answers as an anonymous visitor and shows nothing, because `GRIST_FORCE_LOGIN` is on. Removing someone from your Ployz organization locks them out of the Grist pages but not out of the API: their API keys and session keep working, so also remove them from your documents and workspaces in Grist. `GRIST_FORCE_LOGIN` also means documents can't be shared publicly with people outside your organization.",
    },
    {
      q: "Where does Grist keep my documents?",
      a: "Each document is a SQLite file. Grist works on it in the grist service and uploads it to the S3 store in the template about 15 seconds after each change, keeping every version, which is what **Document history** → **Snapshots** shows. A deploy stops the old grist service gracefully, which uploads open documents first. The users, sites and sharing live in PostgreSQL, and sessions in Redis. Attachments go to the S3 store too. The grist service keeps nothing on disk.",
    },
    {
      q: "Is it safe to run other people's formulas?",
      a: "Formulas are Python, so the template runs them in Grist's gVisor sandbox (`GRIST_SANDBOX_FLAVOR=gvisor`), which keeps each document's formulas away from the server and its secrets. The **Admin Panel** shows it under **Sandboxing** as **OK: gvisor**.",
    },
    {
      q: "What is the boot key?",
      a: "Grist's emergency admin sign-in. The template generates `GRIST_BOOT_KEY` as a Sealed variable, so nobody can read it, and Ployz masks it in the logs. You don't need it: the admin email from the install signs you in as admin.",
    },
    {
      q: "Does Grist send email?",
      a: "No. Grist Community has no email, so there are no invitation, notification or password-reset emails, and no passwords to reset: everyone signs in through Ployz. When you share a document, tell the person yourself.",
    },
    {
      q: "Community or full Grist?",
      a: "This template runs Grist Community from the `grist-oss` image, open source under the Apache 2.0 license with no limit on users, documents or rows. Grist Labs' default image also bundles the full edition, with automations, email notifications, the AI assistant and admin controls, which needs an activation key from Grist Labs.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["teable", "baserow", "n8n"],
};
