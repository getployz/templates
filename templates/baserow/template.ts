import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["baserow", "airtable-alternative", "no-code", "database", "spreadsheet", "postgres", "redis", "s3"],
  website: "https://baserow.io",
  repository: "https://github.com/baserow/baserow",
  docs: "https://baserow.io/docs/installation/install-with-docker",
  author: "getployz",
  primaryKeyword: "baserow self hosted",
  secondaryKeywords: [
    "self host baserow",
    "baserow docker",
    "baserow docker compose",
    "open source airtable alternative",
    "airtable alternative self hosted",
  ],
  title: "Self-host Baserow, the open source Airtable alternative",
  summary: "Run Baserow on PostgreSQL, Redis and S3 storage on a server you rent: spreadsheet-style databases, forms, apps and a REST API, with no per-seat price.",
  about: "Baserow is an open source no-code database, in the spirit of Airtable. You build databases of tables with typed fields such as files, links to other tables, formulas and dates, look at them as grids, galleries and forms, and work on them with your team in real time. On top of that it builds applications, dashboards and automations, and every table gets a REST API.\n\nIt suits a team that outgrew spreadsheets but doesn't want to pay per seat. This template runs Baserow on PostgreSQL and Redis, keeps uploaded files in an S3 store so the Baserow service keeps nothing on disk, and lets the first person to sign up become the admin.",
  replaces: [
    {
      name: "Airtable Team",
      url: "https://airtable.com/pricing",
      price: "$20 per seat a month, billed annually",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Baserow address, shown on the baserow service in the Ployz dashboard, once the deploy finishes. The first start sets up the database and takes a few minutes.",
    "Baserow opens on **Create account**. Enter your email, name and a password and choose **Get started**. The first account becomes Baserow's admin, so do it right after the deploy.",
    "Baserow walks you through your first database: name it, pick what to track and which fields every row gets, and it opens a table with a few example rows. Add your own rows in the grid.",
    "Choose **+** at the end of the column headers, pick **File**, name the field and choose **Create**. Select a cell in it, press Enter and upload an image; Baserow shows its thumbnail in the grid.",
    "Choose your name at the bottom left, then **Admin tools** → **Settings**, and turn off **Allow creating new accounts** unless you want anyone with the address to sign up. Invite your team from **Members** instead.",
    "To use the REST API, choose your name → **My settings** → **Database tokens** → **Create token**, pick your workspace, and call `GET /api/database/rows/table/<table id>/?user_field_names=true` on your address with the header `Authorization: Token <token>`. The table id is the number after `/table/` in the table's address.",
  ],
  faqs: [
    {
      q: "Who can open my Baserow?",
      a: "Anyone with the address reaches Baserow's sign-in page. Baserow keeps its own accounts, so there's no Ployz login in front of it: shared views, forms and published applications must open for people without an account, and scripts call the REST API with their own tokens. The first person to sign up becomes the admin. Sign-ups stay open until you turn off **Allow creating new accounts** under your name → **Admin tools** → **Settings**; people who sign up later see none of your workspaces unless you invite them.",
    },
    {
      q: "Where does Baserow keep my data?",
      a: "Workspaces, databases, tables, rows and users live in the PostgreSQL service, and Redis holds Baserow's job queue, cache and real-time updates. Files you upload to rows, their thumbnails and your exports go to the S3 store in the template. The baserow service keeps nothing on disk. The template generates `SECRET_KEY`, `BASEROW_JWT_SIGNING_KEY` and `BASEROW_ENCRYPTION_KEY`, which sign sessions and tokens and encrypt the credentials of MCP servers Baserow connects to; keep all three.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Baserow links your browser straight to each uploaded file and thumbnail, so the store must be reachable from outside your Servers. Anyone can read a file whose link they have, as in a standard Baserow install, but each link holds a long random name and nobody can list the files without the store's generated keys.",
    },
    {
      q: "Does Baserow send email?",
      a: "Not until you set it up. The template points Baserow's mail at an address with no mail server, so invitations, notifications and password-reset emails fail instead of being written to the logs. To send them, set `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `FROM_EMAIL`, and `EMAIL_SMTP_USE_TLS=true` (or `EMAIL_SMTP_USE_SSL=true` on port 465) on the baserow service and deploy. Without email, share invitation links from **Members** instead.",
    },
    {
      q: "Can I import from Airtable?",
      a: "Yes. In Airtable, share the whole base publicly by link. In Baserow, choose **Add new...** → **Database** → **Import from Airtable** and paste that link. Baserow copies most tables, fields, rows and files, and adds an **Airtable import report** table listing anything it couldn't bring over.",
    },
    {
      q: "Is self-hosted Baserow free?",
      a: "Yes. Baserow's core is open source under the MIT license, with no limit on users, rows or storage when you host it yourself. Premium and Enterprise features, such as kanban, calendar and timeline views, row comments and audit logs, need a paid license from Baserow. Your hosting provider bills you for the server.",
    },
  ],
  license: "MIT",
  verified: "2026-12-16",
  pairsWith: ["nocodb", "n8n"],
};

import { base64, group, hex, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const version = 3;

const db = postgres("postgres", { database: "baserow" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "baserow", public: true, publicRead: ["baserow/*"] });

const app = service("baserow", {
  image: "baserow/baserow:3.0.1",
  template: { id: "baserow", version },
  preDeployCommand: ["/baserow.sh", "backend-cmd", "manage", "locked_migrate"],
  preDeployTimeout: 1800,
  healthcheck: {
    command: ["/bin/bash", "-c", "curl -fs -o /dev/null http://127.0.0.1:3000/_health/ && curl -fs -o /dev/null http://127.0.0.1:8000/api/_health/"],
    timeoutSeconds: 300,
  },
  public: { port: 80 },
  env: {
    PORT: "3000",
    BASEROW_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DISABLE_VOLUME_CHECK: "yes",
    BASEROW_RUN_MINIMAL: "true",
    BASEROW_AMOUNT_OF_GUNICORN_WORKERS: "2",
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    SECRET_KEY: hex(32),
    BASEROW_JWT_SIGNING_KEY: hex(32),
    BASEROW_ENCRYPTION_KEY: base64(33),
    EMAIL_SMTP: "true",
    EMAIL_SMTP_HOST: "127.0.0.1",
    EMAIL_SMTP_PORT: "25",
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    AWS_STORAGE_BUCKET_NAME: "baserow",
    AWS_S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    AWS_S3_REGION_NAME: s3.env.S3_REGION,
    AWS_S3_ADDRESSING_STYLE: "path",
    AWS_S3_CUSTOM_DOMAIN: `${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/baserow`,
  },
});

export default template({
  id: "baserow",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.0",
  name: "Baserow",
  description: "An open source no-code database and Airtable alternative, with forms, apps and a REST API, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "baserow",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Baserow", ["baserow", "postgres", "redis", "s3"])],
});
