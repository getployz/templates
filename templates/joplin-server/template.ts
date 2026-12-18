import { group, hex, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "joplin" });

/**
 * Joplin answers 404 "Invalid origin" to a request whose Host isn't APP_BASE_URL's, so an HTTP probe on the
 * container's own address can never pass. The image has neither curl nor wget, so Node asks /api/ping with the
 * public host.
 */
const ping =
  "require('http').get({host:'127.0.0.1',port:22300,path:'/api/ping',headers:{host:new URL(process.env.APP_BASE_URL).host}},(r)=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))";

const app = service("joplin-server", {
  image: "joplin/server:3.7.6",
  template: { id: "joplin-server", version },
  healthcheck: { command: ["node", "-e", ping], timeoutSeconds: 180 },
  public: { port: 22300 },
  env: {
    APP_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APP_PORT: "22300",
    DB_CLIENT: "pg",
    POSTGRES_CONNECTION_STRING: db.env.DATABASE_URL,
    DEFAULT_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    MFA_ENABLED: "1",
    MFA_ENCRYPTION_KEY: hex(32),
  },
});

export default template({
  id: "joplin-server",
  version,
  appVersion: "3.7",
  name: "Joplin Server",
  description: "The sync server for the Joplin note-taking apps: keep notes, notebooks and attachments in sync across desktop, phone and terminal, with sharing and published notes.",
  category: "productivity",
  icon: "joplin-server",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters, without spaces. You sign in as admin@localhost with it, so save it in your password manager.",
      minLength: 12,
      pattern: "\\S+",
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Joplin Server", ["joplin-server", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["joplin", "joplin server", "notes", "note taking", "sync server", "markdown", "evernote alternative"],
  website: "https://joplinapp.org",
  repository: "https://github.com/laurent22/joplin",
  docs: "https://joplinapp.org/help/install/server_docker",
  author: "getployz",
  primaryKeyword: "joplin server self hosted",
  secondaryKeywords: [
    "joplin server docker",
    "self host joplin server",
    "joplin sync server",
    "joplin server docker compose",
    "joplin server postgres",
    "joplin cloud alternative",
  ],
  title: "Self-host Joplin Server with Docker, the sync server for Joplin notes",
  summary: "Run Joplin Server with PostgreSQL on a server you rent: sync your Joplin notes between desktop, phone and terminal, share notebooks and publish notes online.",
  about:
    "Joplin is a note-taking app for Markdown notes, to-dos and attachments, with apps for Windows, macOS, Linux, Android, iOS and the terminal. The apps keep notes on each device and sync them through a sync target, and Joplin Server is the one built for it: it syncs faster than WebDAV or a file share, and adds what file-based sync can't, such as sharing a notebook with another user of your server and publishing a note as a web page.\n\nThis template runs Joplin Server on PostgreSQL, which holds notes, attachments and accounts, so the app service keeps nothing on disk. You manage it in a small admin web UI, where you add a user for each person, and everyone uses the Joplin apps they already have. End-to-end encryption is a setting in the apps, so the server can store notes it can't read.",
  replaces: [
    {
      name: "Joplin Cloud Pro",
      url: "https://joplinapp.org/plans/",
      price: "€5.99 a month",
    },
    {
      name: "Evernote Personal",
      url: "https://evernote.com/compare-plans",
      price: "$14.99 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Joplin Server and PostgreSQL used about 240 MB of memory at idle on our test Server, so they fit beside other apps.",
  },
  firstSteps: [
    "Open your Joplin Server address, shown on the joplin-server service in the dashboard, once the deploy finishes.",
    "Sign in with the email `admin@localhost` and the admin password you chose at install. You land on the admin dashboard.",
    "Choose **Users** → **Add user**, fill in your name, your own email and a password, and choose **Create user**. Keep the admin account for running the server.",
    "In the Joplin app on your computer or phone, open its settings, then **Synchronisation**. Pick **Joplin Server** as the target, enter your address, the new account's email and its password, choose **Check synchronisation configuration**, then **Synchronise**. Your notes upload, and every other app you set up the same way gets them.",
  ],
  faqs: [
    {
      q: "Is self-hosted Joplin Server free?",
      a: "For personal use, yes. The Joplin apps are open source under the AGPL-3.0, but Joplin Server has its own Personal Use License: you, your family and friends can use it free for non-commercial notes, while a business or any commercial use needs a Joplin Server Business licence from Joplin. You pay your hosting provider for the server.",
    },
    {
      q: "Who can sign in to my Joplin Server?",
      a: "Only the accounts you create. Joplin Server has no sign-up page: the admin adds each user under **Admin** → **Users**. It starts with one admin, `admin@localhost`, whose password you chose at install, so nobody else can sign in before you. Joplin Server keeps its own accounts, which the apps sign in with, so there's no Ployz login in front of it.",
    },
    {
      q: "Why does it say the default admin password hasn't been changed?",
      a: "Joplin Server reminds an admin whose password is still the one it was installed with. Yours came from the install form, not a shared default, so the warning is harmless, but changing it clears it: choose your name at the top right to open **Your profile**, type a new password and choose **Update profile**. You can change the admin's email there too.",
    },
    {
      q: "Which Joplin apps can sync with it?",
      a: "All of them: Joplin for Windows, macOS and Linux, for Android and iOS, and the terminal app. In each, pick **Joplin Server** as the sync target with your address, email and password. Use one Joplin Server account per person, and give each of that person's devices the same account.",
    },
    {
      q: "Can Joplin Server read my notes?",
      a: "By default it stores them as the apps send them, readable by the server and its database. Turn on end-to-end encryption in the Joplin app's settings under **Encryption**, with a master password. The apps then encrypt notes and attachments before they upload, and other devices ask for the same password.",
    },
    {
      q: "How do I share notes?",
      a: "In a Joplin desktop app synced with your server, right-click a notebook and choose **Share notebook** to share it with another user of your server by email; they accept it in their app. Right-click a note and choose **Publish note** to get a public link on your address that anyone can open in a browser.",
    },
    {
      q: "Does Joplin Server send email?",
      a: "Not until you add a mail server. Without one, Joplin Server keeps each email it would send under **Admin** → **Emails**, where the admin can open it and pass the link on: a password reset from **I forgot my password**, or the welcome email whose link confirms a new account. Until a new user opens that link, their home page says an activation email was sent; their sync works either way. To send them, add `MAILER_ENABLED=true`, `MAILER_HOST`, `MAILER_PORT`, `MAILER_SECURITY` (`tls`, `starttls` or `none`), `MAILER_AUTH_USER`, `MAILER_AUTH_PASSWORD`, `MAILER_NOREPLY_NAME` and `MAILER_NOREPLY_EMAIL` to the joplin-server service in the dashboard and deploy.",
    },
    {
      q: "Can I turn on two-factor sign-in?",
      a: "Yes. The template turns on Joplin Server's multi-factor authentication with a generated key. Each user chooses their name at the top right, then **Enable multi-factor authentication**, and pairs an authenticator app by scanning the QR code.",
    },
    {
      q: "Where are my notes stored?",
      a: "Everything, notes, attachments and accounts included, is in the PostgreSQL service, so the joplin-server service keeps nothing on disk. Each Joplin app also keeps a full copy of its own account's notes.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the joplin-server service in the dashboard and point its DNS at your server. `APP_BASE_URL` follows the first domain on the service, so Joplin Server answers on it after you deploy. Then change the server address in each app's sync settings to match, since Joplin Server answers only on its own address.",
    },
    {
      q: "How do I back up Joplin Server?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `joplin-server-postgres-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). A synced Joplin desktop app is also a full copy, and **File** → **Export all** there saves a JEX archive of every note.",
    },
  ],
  pairsWith: ["trilium", "memos", "vaultwarden"],
  license: "LicenseRef-Joplin-Server-Personal-Use",
  licenseNote: "Joplin Server is source-available under its Personal Use License: free for personal, non-commercial use, while a business needs a Joplin Server Business licence. The Joplin apps are AGPL-3.0.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 238,
    services: {
      "joplin-server": 209,
      postgres: 29,
    },
    diskMb: 14,
  },
};
