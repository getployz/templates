import { config, group, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "2.1.1";

const db = postgres("postgres", { database: "privatebin" });

/**
 * PrivateBin reads conf.php from /srv/cfg. PHP expands each `${…}` from php-fpm's environment, which the image fills
 * with the four STORAGE_* variables, so the database password stays in a Sealed variable. Settings left out keep
 * upstream's defaults (cfg/conf.sample.php).
 */
const settings = `;<?php http_response_code(403); /*
; PrivateBin settings. Every option is described in cfg/conf.sample.php:
; https://github.com/PrivateBin/PrivateBin/blob/master/cfg/conf.sample.php
; Edit this file in the Ployz dashboard and deploy to apply a change.

[main]
; Let people attach files to a paste (encrypted in the browser like the text).
fileupload = false

; Largest paste, comment or attachment in bytes. The image's PHP accepts up to 15 MB.
sizelimit = 10485760

[expire]
default = "1week"

[traffic]
; Seconds between two new pastes from the same visitor. 0 turns the limit off.
limit = 10

; The address of each visitor comes from Ployz's proxy.
header = "X_FORWARDED_FOR"

; Only these addresses or ranges may create pastes, comma separated, such as "203.0.113.7,198.51.100.0/24".
; Anyone can still read a paste they have the link to.
; creators = ""

[purge]
limit = 300
batchsize = 10

[model]
class = Database

[model_options]
dsn = "pgsql:host=\${STORAGE_HOST};port=5432;dbname=\${STORAGE_CONTAINER}"
tbl = "privatebin_"
usr = "\${STORAGE_LOGIN}"
pwd = "\${STORAGE_PASSWORD}"
`;

const app = service("privatebin", {
  image: `privatebin/nginx-fpm-alpine:${VERSION}`,
  template: { id: "privatebin", version },
  healthcheck: {
    command: ["wget", "-q", "-O", "/dev/null", "--header", "X-Requested-With: JSONHttpRequest", "http://127.0.0.1:8080/?pasteid=0000000000000000"],
    timeoutSeconds: 60,
  },
  public: { port: 8080 },
  env: {
    STORAGE_HOST: db.env.PGHOST,
    STORAGE_LOGIN: db.env.PGUSER,
    STORAGE_PASSWORD: db.env.PGPASSWORD,
    STORAGE_CONTAINER: db.env.PGDATABASE,
  },
});

export default template({
  id: "privatebin",
  version,
  appVersion: VERSION,
  name: "PrivateBin",
  description: "A zero-knowledge pastebin: text, code and files are encrypted in the browser before upload, so the server never sees what you share. On PostgreSQL.",
  category: "security",
  icon: "privatebin",
  services: [app, db.service],
  volumes: db.volumes,
  configs: [config("settings", [{ name: "conf.php", content: settings }], [{ service: "privatebin", path: "/srv/cfg" }])],
  groups: [group("PrivateBin", ["privatebin", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["privatebin", "pastebin", "paste", "encryption", "zero knowledge", "secure sharing", "code snippets", "postgres"],
  website: "https://privatebin.info",
  repository: "https://github.com/PrivateBin/PrivateBin",
  docs: "https://github.com/PrivateBin/PrivateBin/wiki",
  author: "getployz",
  primaryKeyword: "privatebin self hosted",
  secondaryKeywords: [
    "privatebin docker",
    "self host privatebin",
    "self hosted pastebin",
    "encrypted pastebin",
    "privatebin postgres",
    "pastebin alternative",
  ],
  title: "Self-host PrivateBin, an encrypted pastebin",
  summary: "Run PrivateBin on a server you rent: share text, code and passwords through links that expire or burn after reading, encrypted so your server can't read them.",
  about:
    "PrivateBin is a pastebin where the server knows nothing about what you paste. Your browser encrypts the text with AES-256 before it's sent, and the key travels only in the part of the link after `#`, which browsers never send to a server. Whoever has the link can read the paste; your server, its database and its backups hold only ciphertext.\n\nIt's made for handing over things you wouldn't put in a chat log: a password, an API key, a config file, a stack trace from a customer's system. Each paste can expire after five minutes or a year, burn after its first reading, or ask for an extra password. Pastes show as plain text, highlighted source code or Markdown, can carry a comment thread, and come with a QR code for moving them to a phone. This template runs the official image on PostgreSQL, so the PrivateBin service keeps nothing on disk.",
  replaces: [
    {
      name: "Pastebin PRO",
      url: "https://pastebin.com/pro",
      price: "$2.95 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 0.5,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. PrivateBin and PostgreSQL use about 70 MB of memory at rest, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your PrivateBin address, shown on the privatebin service in the dashboard, once the deploy finishes. There's no account or setup: it opens on a new paste.",
    "Type or paste your text, pick when it expires, and tick **Burn after reading** for a password or key you hand over once. Add a password under **Password** if the link alone isn't enough.",
    "Choose **Create**. Copy the link it shows and send it to the reader: the key is in the part after `#`, so a link missing it can't be opened by anyone, including you.",
    "Open the link in another browser to read it. A burn-after-reading paste is deleted once it's opened, and you can delete any paste early with the delete link shown after **Create**.",
  ],
  faqs: [
    {
      q: "Is self-hosted PrivateBin free?",
      a: "Yes. PrivateBin is open source under the zlib/libpng license, with no paid edition and no limit on pastes, so you pay only for the server.",
    },
    {
      q: "Can my server or Ployz read my pastes?",
      a: "No. Your browser encrypts each paste and its attachment with AES-256-GCM before sending it, and the key sits in the link after `#`, which browsers never send to a server. PostgreSQL holds only ciphertext and when each paste expires. Whoever has the full link can read it, so send links over a channel you trust, and add a paste password for anything sensitive.",
    },
    {
      q: "Who can create pastes on my PrivateBin?",
      a: "Anyone with the address, as on privatebin.net: PrivateBin has no accounts, and readers outside your team need to open your links, so there's no Ployz login in front of it. Each visitor can create one paste every 10 seconds. To let only your office or VPN create pastes, open the **privatebin-settings** config on the privatebin service in the dashboard, set `creators` under `[traffic]` to your addresses, such as `creators = \"203.0.113.7,198.51.100.0/24\"`, and deploy. Everyone can still read the pastes they have links to.",
    },
    {
      q: "How do I allow file attachments?",
      a: "Open the **privatebin-settings** config on the privatebin service in the dashboard, set `fileupload = true` under `[main]` and deploy. Attachments are encrypted in the browser like the text and count toward `sizelimit`, 10 MB by default. The image's PHP accepts up to 15 MB per upload, so keep `sizelimit` below that.",
    },
    {
      q: "How do I change PrivateBin's settings?",
      a: "Open the **privatebin-settings** config on the privatebin service in the dashboard, edit `conf.php` and deploy. Every option is in upstream's [conf.sample.php](https://github.com/PrivateBin/PrivateBin/blob/master/cfg/conf.sample.php), with the default expiry under `[expire]`, the expiry choices under `[expire_options]`, a project name, discussions, Markdown and the theme under `[main]`. Keep the `[model]` and `[model_options]` sections, which point PrivateBin at the PostgreSQL service. If the file has a mistake, the health check fails and the deploy stops, so the running PrivateBin keeps going.",
    },
    {
      q: "Where are my pastes stored?",
      a: "In the PostgreSQL service, in the `privatebin` database, as ciphertext. Expired pastes are deleted when someone creates a new paste, at most every 5 minutes. The privatebin service itself keeps nothing on disk.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the privatebin service in the dashboard and point its DNS at your server. PrivateBin builds each link from the address it was opened on, so pastes made on the new domain link to it, and old links keep working while the old address stays on the service.",
    },
    {
      q: "How do I back up PrivateBin?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `privatebin-postgres-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). A backup holds only ciphertext, and restoring it brings back pastes that haven't expired.",
    },
  ],
  pairsWith: ["vaultwarden", "excalidraw", "it-tools"],
  license: "Zlib",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 69,
    services: {
      privatebin: 25,
      postgres: 44,
    },
    diskMb: 13,
  },
};
