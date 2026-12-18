import { group, hex, postgres, redis, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "cloudreve" });
const cache = redis("redis");

/**
 * Cloudreve reads `CR_CONF_<Section>__<Key>` over its conf.ini (the `.` form isn't a valid Ployz variable name), and `CR_SETTING_DEFAULT_<name>` only when it first
 * writes that setting to the database, so the site URL is a starting value an admin changes in Cloudreve. Uploads go
 * to the default "local" storage policy on the volume: Cloudreve's S3 policies hand browsers presigned URLs, which
 * need a public bucket with CORS, so S3 is left for an admin to add.
 */
const app = service("cloudreve", {
  image: "cloudreve/cloudreve:v4",
  template: { id: "cloudreve", version },
  healthcheck: { path: "/api/v4/site/ping", port: 5212, timeoutSeconds: 120 },
  public: { port: 5212 },
  env: {
    TZ: "UTC",
    CR_CONF_System__SessionSecret: hex(32),
    CR_CONF_Database__Type: "postgres",
    CR_CONF_Database__Host: db.env.PGHOST,
    CR_CONF_Database__Port: db.env.PGPORT,
    CR_CONF_Database__User: db.env.PGUSER,
    CR_CONF_Database__Password: db.env.PGPASSWORD,
    CR_CONF_Database__Name: db.env.PGDATABASE,
    CR_CONF_Redis__Server: `${cache.env.REDISHOST}:${cache.env.REDISPORT}`,
    CR_CONF_Redis__Password: cache.env.REDISPASSWORD,
    CR_SETTING_DEFAULT_siteURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "cloudreve",
  version,
  requires: ["healthcheck_port"],
  appVersion: "4",
  name: "Cloudreve",
  description: "A light self-hosted cloud drive: upload, preview, share and sync files from the browser or WebDAV, on PostgreSQL and Redis.",
  category: "storage",
  icon: "cloudreve",
  services: [app, db.service, cache.service],
  volumes: [volume("data", [{ service: "cloudreve", path: "/cloudreve/data" }], { sizeGb: 25 }), ...db.volumes, ...cache.volumes],
  groups: [group("Cloudreve", ["cloudreve", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["cloudreve", "cloud drive", "file sharing", "file manager", "webdav", "cloud storage", "dropbox alternative", "storage"],
  website: "https://cloudreve.org",
  repository: "https://github.com/cloudreve/cloudreve",
  docs: "https://docs.cloudreve.org/en/",
  author: "getployz",
  primaryKeyword: "cloudreve docker",
  secondaryKeywords: ["cloudreve docker compose", "self host cloudreve", "cloudreve v4", "self hosted cloud drive", "self hosted file sharing", "dropbox alternative"],
  title: "Self-host Cloudreve with Docker: a light cloud drive",
  summary: "Run Cloudreve on your own server with PostgreSQL and Redis: a cloud drive for uploading, previewing and sharing files, with WebDAV and multiple users.",
  about:
    "Cloudreve is a cloud drive you run yourself. Each user gets their own drive in the browser: upload by drag and drop, organise folders, preview photos, videos, music, PDFs and office documents, play media, tag and search files, keep older versions, and send share links with a password or expiry date. Mount the drive on a computer over WebDAV, give users storage quotas through groups, and add more storage later, such as an S3 bucket, OneDrive or another server.\n\nIt's the light option next to Nextcloud and Seafile: one Go program that does files and sharing well, without the app store, calendar or office suite. This template runs Cloudreve's official Docker image with PostgreSQL for its database, Redis for sessions and its cache, and your files on a volume on your server.",
  replaces: [
    {
      name: "Dropbox Plus",
      url: "https://www.dropbox.com/plans",
      price: "$11.99 a month billed yearly",
    },
    {
      name: "Google One 2 TB",
      url: "https://one.google.com/about/plans",
      price: "$9.99 a month",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026. Cloudreve, PostgreSQL and Redis together use about 200 MB of memory at rest; making thumbnails for videos and office files takes more CPU for a moment. The disk is what grows: size it from how much you plan to store.",
  },
  firstSteps: [
    "Open your Cloudreve address, shown on the cloudreve service in the dashboard, choose **Sign up** and create your account. The first account becomes the admin, so do it right after the deploy.",
    "Drag files or a folder into **My Files**, or choose **New** → **Upload files**. Click one to preview it.",
    "Right-click a file and choose **Share** to get a link anyone can open, with an optional password and expiry date.",
    "Choose **Dashboard** in the sidebar, then **Settings** → **User session**, turn off **Accept new signups** and choose **Save**, unless you want anyone with the address to get a drive. Add people yourself under **Dashboard** → **Users**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Cloudreve free?",
      a: "Yes. This template runs Cloudreve's community edition, which is free software under the GPL-3.0 license, with no limits on users or storage. Cloudreve also sells a Pro edition with extra features, which this template doesn't use. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "How is Cloudreve different from Nextcloud and Seafile?",
      a: "Cloudreve does files and sharing, and stays light: one Go program, PostgreSQL and Redis, about 200 MB of memory. Nextcloud adds calendars, contacts, an app store and office editing, and needs more server. Seafile syncs large libraries fastest with its own desktop client. Pick Cloudreve for a quick personal or family drive with share links and WebDAV.",
    },
    {
      q: "Who can sign in?",
      a: "Cloudreve keeps its own accounts, so there's no Ployz login in front of it. The first account to sign up becomes the admin. Sign-up stays open until you turn off **Accept new signups** under **Dashboard** → **Settings** → **User session**; new users join the default group with its storage quota. The admin adds people under **Dashboard** → **Users**.",
    },
    {
      q: "Where are my files stored, and how much space is there?",
      a: "On the `cloudreve-data` volume, 25 GB to start, through Cloudreve's default local storage policy. Grow it any time under the volume's **Settings** → **Storage limit** → **Grow** in the dashboard while Cloudreve keeps running. Each user's quota comes from their group, 1 GB for new users at first: change it under **Dashboard** → **Groups**.",
    },
    {
      q: "Can Cloudreve store files in S3?",
      a: "Yes. Add an S3 bucket under **Dashboard** → **Storage Policy**, then pick that policy for a group under **Dashboard** → **Groups**. Browsers upload to and download from the bucket directly, so it needs a public address and a CORS rule for your Cloudreve address; Cloudreve can set the CORS rule up for you when you create the policy; see its [storage policy guide](https://docs.cloudreve.org/en/usage/storage/). Files already uploaded stay on the volume.",
    },
    {
      q: "Can I mount Cloudreve as a drive with WebDAV?",
      a: "Yes. Choose **Connect & Mount** in the sidebar, then **Create new account**, give it a name and pick a folder. Connect your WebDAV client to `https://<your address>/dav` with your Cloudreve email and the password Cloudreve shows for that account. Only the admin group has WebDAV at first: turn it on for other groups under **Dashboard** → **Groups**.",
    },
    {
      q: "Does Cloudreve send email?",
      a: "Not until you set it up. Without email, sign-up works with no confirmation and **Forgot password** can't send a link, so the admin resets passwords under **Dashboard** → **Users**. To send mail, fill in SMTP under **Dashboard** → **Settings** → **Email**; Cloudreve keeps it in its database.",
    },
    {
      q: "Do offline downloads work?",
      a: "Yes, for HTTP, magnet and torrent links, through the aria2 that comes in Cloudreve's image. Torrents download, but other peers can't reach it on port 6888, because Ployz only publishes web addresses, so seeding is slow. Only the admin group can use offline downloads at first: turn them on for other groups under **Dashboard** → **Groups**.",
    },
    {
      q: "Why does the template set TZ to UTC?",
      a: "Cloudreve's image is set to China's time zone, which shows up in its logs and in date placeholders such as `{date}` in storage policy paths. The template sets `TZ` to `UTC` instead. To use your own zone, change the `TZ` variable on the cloudreve service, for example to `Europe/Berlin`, and deploy.",
    },
    {
      q: "How is this different from Cloudreve's Docker Compose?",
      a: "It runs the same official `cloudreve/cloudreve` image on its `v4` track with PostgreSQL and Redis, like upstream's compose file, with passwords and the session secret generated for each install. Ployz adds the https address, health checks and deploys from the dashboard, so there's no reverse proxy to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the cloudreve service in the dashboard and point its DNS at your server, then change **Site URL** under **Dashboard** → **Settings** → **Basic** to the new address, so share links use it.",
    },
    {
      q: "How do I back up Cloudreve?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `cloudreve-data` volume with your files and the `cloudreve-postgres-data` volume with users, folders and share links: see [Back up volumes](/docs/services/backups).",
    },
  ],
  pairsWith: ["filebrowser", "nextcloud", "seafile", "onlyoffice"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
};
