import type { TemplateMeta } from "../../src/meta.ts";
import { variants } from "../../src/helpers.ts";
import { nextcloud } from "./nextcloud.ts";

export const meta: TemplateMeta = {
  tags: ["nextcloud", "file-sync", "file-sharing", "cloud-storage", "webdav", "dropbox-alternative", "google-drive-alternative", "postgres", "redis"],
  website: "https://nextcloud.com",
  repository: "https://github.com/nextcloud/server",
  docs: "https://docs.nextcloud.com/server/latest/admin_manual/",
  author: "getployz",
  primaryKeyword: "nextcloud docker",
  secondaryKeywords: [
    "self host nextcloud",
    "nextcloud docker",
    "nextcloud docker compose",
    "nextcloud hosting",
    "deploy nextcloud",
    "google drive alternative",
    "dropbox alternative",
  ],
  title: "Self-host Nextcloud with Docker: a Google Drive alternative",
  summary: "Run Nextcloud from its official Docker image with PostgreSQL, Redis and background jobs on your server: a Google Drive and Dropbox alternative you own.",
  about: "Nextcloud is an open-source file sync and sharing platform. You keep your files on a server you control and reach them from the web, the desktop sync client for Windows, macOS and Linux, the Android and iOS apps, or any WebDAV client. It shares files and folders with links or other users, keeps old versions and a trash bin, and adds calendars, contacts, notes, office documents and video calls through apps.\n\nIt suits a person, family or team that wants Google Drive or Dropbox without paying per user or handing files to a third party. This template runs the official Nextcloud image (Apache) on PostgreSQL, with Redis for file locking and caching, background jobs on cron, and the https and reverse-proxy settings Nextcloud's admin overview checks for. Pick the **S3 primary storage** variant when you add it to keep files in an S3 store instead of on the Nextcloud volume.",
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Add a bigger disk or a volume for more files.",
  },
  firstSteps: [
    "When you add the template, set the admin username and password. Nextcloud creates that account during the first deploy, which takes a minute or two.",
    "Open your Nextcloud address, shown on the nextcloud service in the dashboard, and sign in with that username and password.",
    "Upload a file from **Files**, then install the desktop or mobile app and connect it to the same address to keep a folder in sync.",
    "Add people under **Accounts**, or share a file or folder with a public link from its **Share** button.",
  ],
  faqs: [
    {
      q: "Is self-hosted Nextcloud free?",
      a: "Yes. Nextcloud Server is open source under the AGPL-3.0, with no limit on users or storage. You pay your hosting provider for the server. Nextcloud sells an optional Enterprise subscription for support and enterprise features.",
    },
    {
      q: "How much memory does Nextcloud need?",
      a: "Nextcloud's own requirements are at least 128 MB of memory per PHP process, with 512 MB recommended. With PostgreSQL and Redis beside it, a 2 vCPU, 4 GB server is a good start for a family or a small team. Disk matters more than memory: pick a server with room for your files, or use the S3 primary storage variant.",
    },
    {
      q: "Do I need Docker Compose to run Nextcloud?",
      a: "No. This template is the setup you'd otherwise write in a Nextcloud docker-compose file: the official `nextcloud` image with its cron script, PostgreSQL and Redis, wired together with generated passwords, plus https on your domain. You deploy it from the dashboard and update it like any other service.",
    },
    {
      q: "Why are there two variants, Local volume and S3 primary storage?",
      a: "**Local volume** (the default) keeps files as plain files on the Nextcloud volume, as Nextcloud's own docs recommend for most installs. It's simpler, and the files stay readable on disk. **S3 primary storage** keeps every file as an object in a bundled S3 store (SeaweedFS), which grows separately from the app. Nextcloud can't switch primary storage after install, so pick before the first deploy.",
    },
    {
      q: "How do I connect the desktop app, the phone app or a WebDAV client?",
      a: "Give the app your Nextcloud address, then sign in in the browser window it opens. For other WebDAV clients, such as a file manager, use `https://<your address>/remote.php/dav/files/<username>/` with an app password from **Personal settings** → **Security** → **Devices & sessions**.",
    },
    {
      q: "How much storage do I get?",
      a: "Local volume starts with a 15 GB volume for files, and S3 primary storage with a 15 GB S3 store. They fit a 40 GB server next to PostgreSQL and Redis. Grow either from the volume's **Settings** in the dashboard while Nextcloud keeps running; the server's disk is the limit.",
    },
    {
      q: "How are background jobs run?",
      a: "The nextcloud service runs Nextcloud's `cron.php` every 5 minutes with the image's own cron script, which is the mode Nextcloud recommends. **Administration settings** → **Basic settings** → **Background jobs** shows when the last job ran.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the nextcloud service in the dashboard and deploy. Nextcloud reads its address from the service on every start, so links and the trusted domain follow the new domain.",
    },
    {
      q: "How do I send email from Nextcloud?",
      a: "Open **Administration settings** → **Basic settings** → **Email server**, enter your SMTP server, and use **Send email** to test it. Nextcloud then sends password resets, share notifications and activity emails.",
    },
    {
      q: "How do I update Nextcloud?",
      a: "The template follows Nextcloud 35, so each deploy picks up its latest 35.x release, and Nextcloud migrates itself on start. Nextcloud upgrades one major version at a time, so move to 36 when this template does.",
    },
  ],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-10",
  pairsWith: ["seaweedfs", "vaultwarden", "uptime-kuma"],
};

export default variants({
  default: "local",
  variants: {
    local: {
      name: "Local volume",
      description: "Files live on the Nextcloud volume as plain files. Simplest, and Nextcloud's own default.",
      spec: nextcloud({ storage: "local" }),
    },
    s3: {
      name: "S3 primary storage",
      description: "Files live in a bundled S3 store that grows apart from the app. Can't be switched after install.",
      spec: nextcloud({ storage: "s3" }),
    },
  },
});
