import { base64, group, postgres, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "0.27";

const db = postgres("postgres", { database: "homebox" });
const s3 = rustfs("s3", { sizeGb: 20, buckets: "homebox" });

const app = service("homebox", {
  image: `ghcr.io/sysadminsmedia/homebox:${VERSION}-rootless`,
  template: { id: "homebox", version },
  healthcheck: { path: "/api/v1/status", port: 7745, timeoutSeconds: 120 },
  public: { port: 7745 },
  env: {
    HBOX_MODE: "production",
    HBOX_DATABASE_DRIVER: "postgres",
    HBOX_DATABASE_HOST: db.env.PGHOST,
    HBOX_DATABASE_PORT: db.env.PGPORT,
    HBOX_DATABASE_USERNAME: db.env.PGUSER,
    HBOX_DATABASE_PASSWORD: db.env.PGPASSWORD,
    HBOX_DATABASE_DATABASE: db.env.PGDATABASE,
    S3_BUCKET: "homebox",
    HBOX_STORAGE_CONN_STRING: `s3://${"${{ S3_BUCKET }}"}?endpoint=${s3.env.S3_ENDPOINT}&region=${s3.env.S3_REGION}&use_path_style=true&disable_https=true`,
    HBOX_STORAGE_PREFIX_PATH: "",
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    HBOX_AUTH_API_KEY_PEPPER: base64(48),
    HBOX_OPTIONS_HOSTNAME: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    HBOX_OPTIONS_TRUST_PROXY: "true",
  },
});

export default template({
  id: "homebox",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "HomeBox",
  description: "A home inventory app: track what you own, where it is, its receipts, manuals and warranties, with QR labels, on PostgreSQL and S3 storage.",
  category: "productivity",
  icon: "homebox",
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("HomeBox", ["homebox", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["homebox", "home inventory", "inventory", "asset tracking", "warranty", "qr labels", "homelab", "postgres"],
  website: "https://homebox.software",
  repository: "https://github.com/sysadminsmedia/homebox",
  docs: "https://homebox.software/en/",
  author: "getployz",
  primaryKeyword: "homebox self hosted",
  secondaryKeywords: [
    "homebox docker",
    "self host homebox",
    "home inventory app self hosted",
    "self hosted inventory management",
    "homebox postgres",
    "sortly alternative",
  ],
  title: "Self-host HomeBox, a home inventory app",
  summary: "Run HomeBox with PostgreSQL and S3 storage on a server you rent: list what you own and where it is, keep receipts and warranties, and print QR labels.",
  about:
    "HomeBox is an inventory for the things in your home, workshop or small office. Each item gets a location, such as a room, a shelf or a box inside a box, tags, a quantity, custom fields, and its purchase price, serial number and warranty date. Attach photos, receipts and manuals so they're there when something breaks, and search across everything from your phone.\n\nPrint QR labels for boxes and shelves, then scan one to see what's inside. HomeBox keeps a maintenance log, warns you through a notifier such as ntfy or Discord about due maintenance and warranties that expire within 30 days, exports to CSV for insurance, and lets your household share one collection through an invite link. This template runs HomeBox on PostgreSQL, with photos and documents in an S3 bucket on RustFS, so the HomeBox service keeps nothing on disk.",
  replaces: [
    {
      name: "Sortly Advanced",
      url: "https://www.sortly.com/pricing/",
      price: "$49 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. HomeBox, PostgreSQL and RustFS use about 140 MB of memory at rest, so it fits beside other apps; photos and documents need disk.",
  },
  firstSteps: [
    "Open your HomeBox address, shown on the homebox service in the dashboard, once the deploy finishes. It opens on its sign-in page.",
    "Choose **Register**, enter your email, name and a password, choose **Register**, then sign in with them. Each account that registers on its own gets a separate collection, so make yours right after the deploy.",
    "Your collection starts with rooms such as Garage and Kitchen under **Locations**; add your own, like a shelf inside the garage. Then choose **Create** → **Item / Asset**, give it a name, a location and a photo, and choose **Create**. On the item, choose **Edit** to add its serial number, attach the receipt or manual, and turn on **Advanced** for the purchase price and warranty.",
    "To share your collection with your household, open **Collection** → **Invites** → **Create Invite** and send them the link it shows. Then, to stop strangers from registering, add the variable `HBOX_OPTIONS_ALLOW_REGISTRATION` = `false` to the homebox service in the dashboard and deploy. Invite links keep working.",
  ],
  faqs: [
    {
      q: "Is self-hosted HomeBox free?",
      a: "Yes. HomeBox is open source under the AGPLv3, with no paid edition and no limit on items, attachments or users, so you pay only for the server.",
    },
    {
      q: "Who can sign up to my HomeBox?",
      a: "Anyone with the address, until you close registration: HomeBox keeps its own accounts, so there's no Ployz login in front of it. Each account that registers on its own gets an empty, separate collection and can't see yours. To share yours, send an invite link from **Collection** → **Invites** → **Create Invite**. Once your household has joined, add `HBOX_OPTIONS_ALLOW_REGISTRATION` = `false` to the homebox service in the dashboard and deploy; the sign-up form goes away, and invite links still work.",
    },
    {
      q: "How do QR labels work?",
      a: "Every item and location has a QR code that opens its page on your HomeBox address. Print a label from the label button on an item, or a sheet of numbered labels ahead of time from **Collection** → **Tools** → **Asset ID Labels**, and stick them on boxes and shelves. Scanning one with your phone's camera opens what's inside, once you're signed in.",
    },
    {
      q: "Where are my items and photos stored?",
      a: "Items, locations, tags and users are in the PostgreSQL service. Photos, receipts and manuals go to the `homebox` bucket on the s3 service (RustFS), which HomeBox reads and serves itself, so the bucket stays private and the homebox service keeps nothing on disk. Uploads are limited to 10 MB each; raise it with the variable `HBOX_WEB_MAX_UPLOAD_SIZE` (in MB) on the homebox service.",
    },
    {
      q: "I forgot my HomeBox password. How do I get back in?",
      a: "HomeBox emails a reset link only when it has a mail server, which this template doesn't set up. Add `HBOX_MAILER_HOST`, `HBOX_MAILER_PORT`, `HBOX_MAILER_USERNAME`, `HBOX_MAILER_PASSWORD` (as a Sealed variable) and `HBOX_MAILER_FROM` to the homebox service and deploy, and **Forgot your password?** on the sign-in page works. Without them, that page says a link is on its way but sends nothing, so keep your password in a password manager.",
    },
    {
      q: "Can I import my existing inventory?",
      a: "Yes. **Collection** → **Tools** → **Import Inventory** reads a CSV with one item per row, with columns for name, location, tags, quantity, prices, serial numbers and warranty; the [import guide](https://homebox.software/en/user-guide/import-csv/) lists them. **Export Inventory** on the same page writes the same format, which also suits an insurance list, and **Start Backup** zips the whole collection with its attachments.",
    },
    {
      q: "Does HomeBox have an API?",
      a: "Yes. Create a key under **Profile** → **API Keys** → **Create API Key** and send it as `Authorization: Bearer <key>` to `https://<your address>/api/v1/…`, documented in the [API reference](https://homebox.software/en/api/). The template generates the server-side pepper HomeBox hashes keys with, so keys keep working across deploys.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the homebox service in the dashboard and point its DNS at your server. `HBOX_OPTIONS_HOSTNAME` follows the first domain on the service, so QR labels and links use it after you deploy. Labels you printed before keep the old address.",
    },
    {
      q: "How do I back up HomeBox?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `homebox-postgres-data` and `homebox-s3-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together, since items in the database point at files in the bucket. **Collection** → **Tools** → **Start Backup** in HomeBox also makes a zip of the collection with its attachments.",
    },
  ],
  pairsWith: ["paperless-ngx", "mealie", "firefly-iii"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 134,
    services: {
      homebox: 26,
      postgres: 47,
      s3: 61,
    },
    diskMb: 14,
  },
};
