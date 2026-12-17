import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["seafile", "file-sync", "file-sharing", "cloud-storage", "dropbox-alternative", "google-drive-alternative", "mysql", "redis"],
  website: "https://www.seafile.com/en/home/",
  repository: "https://github.com/haiwen/seafile-server",
  docs: "https://manual.seafile.com/latest/",
  author: "getployz",
  primaryKeyword: "seafile docker",
  secondaryKeywords: [
    "self host seafile",
    "seafile self hosted",
    "seafile docker compose",
    "seafile community edition",
    "deploy seafile",
    "dropbox alternative",
  ],
  title: "Self-host Seafile Community Edition with Docker: fast file sync you own",
  summary: "Run Seafile Community Edition on MySQL and Redis on your own server: file sync and sharing with desktop and mobile clients, your admin set at install.",
  about: "Seafile is an open-source file sync and sharing server built for speed. Files live in libraries, which the desktop client keeps in sync on Windows, macOS and Linux, and the mobile apps and web interface open anywhere. It syncs only the changed blocks of a file, keeps a version history and a trash for every library, shares files and folders with links or other users, and can encrypt a library with a password only its users know.\n\nIt suits a person, family or team that wants Dropbox or Google Drive sync without paying per user or handing files to a third party, and that cares more about fast, reliable sync than about calendars and office apps. This template runs Seafile Community Edition from its official Docker image, with MySQL for accounts and library metadata, Redis as its cache, and your files on a volume. You choose the admin email and password when you add it.",
  replaces: [
    {
      name: "Dropbox Plus",
      url: "https://www.dropbox.com/plans",
      price: "$11.99 a month, or $9.99 billed yearly, for 2 TB and one person",
    },
    {
      name: "Google One 2 TB",
      url: "https://one.google.com/about/plans",
      price: "$9.99 a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Add a bigger disk for more files.",
  },
  firstSteps: [
    "When you add the template, enter the admin email and password. Seafile creates that account on its first start, which takes a minute or two after MySQL is up.",
    "Open your Seafile address, shown on the seafile service in the dashboard, and sign in with that email and password.",
    "Seafile opens on **Libraries**, with **My Library** made for you. Open it, choose **+** next to its name → **Upload Files**, and pick a file.",
    "Install the Seafile desktop client, add an account with your Seafile address, email and password, then choose **Sync this library** on My Library to keep it in a folder on your computer.",
    "Add people from your avatar → **System Admin** → **Users**, or share a file or folder with a link from its **Share** button.",
  ],
  faqs: [
    {
      q: "Is self-hosted Seafile free?",
      a: "Yes. Seafile Community Edition is open source: the server core under the AGPL-3.0 and the Seahub web interface under the Apache-2.0 license, with no limit on users or storage. You pay your hosting provider for the server. Seafile Ltd. sells a Professional Edition with extras such as full-text search, S3 storage and online office editing, which is free for up to three users.",
    },
    {
      q: "Seafile or Nextcloud?",
      a: "Seafile does one thing, file sync and sharing, and does it fast: it syncs only the changed blocks of a file and copes well with large libraries and many small files. Nextcloud does file sync too, plus calendars, contacts, office documents, video calls and hundreds of apps. Pick Seafile for sync speed on a small server, Nextcloud for a full suite.",
    },
    {
      q: "How do I connect the desktop or phone app?",
      a: "Install the Seafile client from seafile.com/en/download, choose **Add an account**, and enter your Seafile address with `https://`, your email and your password. Choose **Sync this library** on a library to keep it in a local folder. The Android and iOS apps take the same address and sign-in.",
    },
    {
      q: "Who can open my Seafile?",
      a: "Anyone with the address reaches Seafile's own sign-in page, and the sync clients talk to the same address. Seafile keeps its own accounts, so there's no Ployz login in front of it. Sign-up is off: the admin adds people from their avatar → **System Admin** → **Users**, and everyone else needs a link someone shared.",
    },
    {
      q: "Where does Seafile keep my files?",
      a: "Files are stored as deduplicated blocks on the 20 GB seafile-data volume, with Seafile's settings and logs. MySQL holds accounts, libraries, shares and the file index, and Redis is a cache that can be emptied at any time. Grow the volume from its **Settings** in the dashboard; the server's disk is the limit. Storing files in S3 is a Professional Edition feature, so this template uses the volume.",
    },
    {
      q: "How do I change the admin password?",
      a: "Change it in Seafile under your avatar → **Settings** → **Password**. The admin email and password you entered at install are only used to create the account on the first start, so changing them on the service afterwards does nothing.",
    },
    {
      q: "Why don't password-reset and share emails arrive?",
      a: "The template doesn't set up email, so Seafile sends none and logs none. When someone forgets their password, the admin resets it from their avatar → **System Admin** → **Users**. Share a link from **Share** and send it yourself instead of using Seafile's email option.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the seafile service in the dashboard and deploy. Seafile reads its address from the service on every start, so share links and the sync clients follow the new domain. Clients set up with the old address need the new one.",
    },
    {
      q: "How do I update Seafile?",
      a: "The template follows Seafile 14.0, so each deploy picks up its latest 14.0.x release, and Seafile migrates its database on start. A move to a new major version comes with a new template version.",
    },
  ],
  license: "AGPL-3.0-only AND Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["nextcloud", "onlyoffice", "vaultwarden"],
};

import { group, input, inputRef, mysql, redis, secret, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const db = mysql("mysql");
const cache = redis("redis");

const app = service("seafile", {
  image: "seafileltd/seafile-mc:14.0-latest",
  template: { id: "seafile", version },
  healthcheck: { path: "/api2/ping/", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    SEAFILE_SERVER_HOSTNAME: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    SEAFILE_SERVER_PROTOCOL: "https",
    CSRF_TRUSTED_ORIGINS: '["https://${{ PLOYZ_PUBLIC_DOMAIN }}"]',
    INIT_SEAFILE_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    INIT_SEAFILE_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    JWT_PRIVATE_KEY: secret(40),
    SEAFILE_MYSQL_DB_HOST: db.env.MYSQLHOST,
    SEAFILE_MYSQL_DB_PORT: db.env.MYSQLPORT,
    SEAFILE_MYSQL_DB_USER: "seafile",
    SEAFILE_MYSQL_DB_PASSWORD: secret(32),
    INIT_SEAFILE_MYSQL_ROOT_PASSWORD: db.env.MYSQLPASSWORD,
    SEAFILE_MYSQL_DB_CCNET_DB_NAME: "ccnet_db",
    SEAFILE_MYSQL_DB_SEAFILE_DB_NAME: "seafile_db",
    SEAFILE_MYSQL_DB_SEAHUB_DB_NAME: "seahub_db",
    CACHE_PROVIDER: "redis",
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    TIME_ZONE: "Etc/UTC",
    SEAFILE_LOG_TO_STDOUT: "true",
    ENABLE_SEADOC: "false",
    ENABLE_NOTIFICATION_SERVER: "false",
  },
});

export default template({
  id: "seafile",
  version,
  requires: ["healthcheck_port"],
  appVersion: "14.0",
  name: "Seafile",
  description: "Fast, open-source file sync and sharing with desktop and mobile clients, on MySQL and Redis.",
  category: "storage",
  icon: "seafile",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Seafile with this email. Seafile makes it the admin account on its first start.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters. Pick a long one you keep in your password manager; you can change it in Seafile later.",
      minLength: 8,
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [volume("seafile-data", [{ service: "seafile", path: "/shared" }], { sizeGb: 20 }), ...db.volumes, ...cache.volumes],
  groups: [group("Seafile", ["seafile", "mysql", "redis"])],
});
