import { config, group, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * Calibre-Web starts with the public login admin / admin123 and never asks to change it. Before the app starts, this
 * puts the starter settings database in place the way the image's own init does, and gives the admin the password
 * chosen at install while it still has the default one, so a password changed later in the app stays.
 */
const setAdmin = `import os
import shutil
import sqlite3

from werkzeug.security import check_password_hash, generate_password_hash

db = "/config/app.db"
if not os.path.exists(db):
    shutil.copyfile("/app/calibre-web-automated/empty_library/app.db", db)
con = sqlite3.connect(db)
row = con.execute("SELECT password FROM user WHERE name = 'admin'").fetchone()
if row and check_password_hash(row[0], "admin123"):
    con.execute("UPDATE user SET password = ? WHERE name = 'admin'", (generate_password_hash(os.environ["ADMIN_PASSWORD"]),))
    con.commit()
    print("Replaced the default admin password with the one chosen at install.")
con.close()
`;

const app = service("calibre-web-automated", {
  image: "crocodilestick/calibre-web-automated:v4.0.8",
  template: { id: "calibre-web-automated", version },
  preDeployCommand: ["/lsiopy/bin/python3", "/etc/cwa-ployz/set-admin.py"],
  preDeployTimeout: 120,
  healthcheck: { path: "/health", port: 8083, timeoutSeconds: 300 },
  public: { port: 8083 },
  env: {
    SESSION_COOKIE_SECURE: "true",
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "calibre-web-automated",
  version,
  requires: ["healthcheck_port"],
  appVersion: "4.0",
  name: "Calibre-Web Automated",
  description: "Your own ebook library in the browser: drop books in and they're converted, tagged and shelved, then read anywhere or synced to a Kobo.",
  category: "media",
  icon: "calibre-web-automated",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 64 characters. You sign in as admin with it; change it later in Calibre-Web Automated.",
      minLength: 8,
      maxLength: 64,
    }),
  ],
  services: [app],
  volumes: [
    volume("data", [{ service: "calibre-web-automated", path: "/config" }], { sizeGb: 5 }),
    volume("library", [{ service: "calibre-web-automated", path: "/calibre-library" }], { sizeGb: 20 }),
    volume("ingest", [{ service: "calibre-web-automated", path: "/cwa-book-ingest" }], { sizeGb: 5 }),
  ],
  configs: [config("setup", [{ name: "set-admin.py", content: setAdmin }], [{ service: "calibre-web-automated", path: "/etc/cwa-ployz" }])],
  groups: [group("Calibre-Web Automated", ["calibre-web-automated"])],
});

export const meta: TemplateMeta = {
  tags: ["calibre-web automated", "calibre-web", "calibre", "ebooks", "ebook library", "kobo sync", "opds", "koreader", "media"],
  website: "https://github.com/crocodilestick/Calibre-Web-Automated",
  repository: "https://github.com/crocodilestick/Calibre-Web-Automated",
  docs: "https://github.com/crocodilestick/Calibre-Web-Automated/wiki",
  author: "getployz",
  primaryKeyword: "calibre-web automated docker",
  secondaryKeywords: [
    "calibre-web docker",
    "self host calibre-web",
    "calibre web server",
    "self hosted ebook library",
    "kobo sync server",
    "opds server",
  ],
  title: "Self-host Calibre-Web Automated with Docker: your own ebook library",
  summary: "Run Calibre-Web Automated on a server you rent: upload ebooks and they're converted, tagged and shelved, then read them anywhere or sync them to your Kobo.",
  about:
    "Calibre-Web Automated is a web app for your ebook collection, built on Calibre-Web and Calibre itself. Upload books in any of almost thirty formats and it converts them to the one you pick (EPUB by default), fetches missing titles, authors and covers, writes your edits into the files themselves, and spots duplicates. You read in the browser, browse the library from ebook apps over OPDS, email books to a Kindle, and sync books, shelves and reading progress with Kobo e-readers and KOReader.\n\nThis template runs Calibre-Web Automated from its official Docker image, with the Calibre library, the settings and the ingest folder on volumes. You choose the admin password when you install, so the app's well-known default login never works on your instance, and you upload books from its own web page, with no SSH or file sync to set up.",
  minServer: {
    cpus: 1,
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and fits beside other apps. Calibre-Web Automated idles at a couple of hundred MB of memory, and converting a book briefly takes a CPU. A typical ebook is 1 to 5 MB, so the 20 GB library holds thousands; comics and PDFs are bigger.",
  },
  firstSteps: [
    "Open your Calibre-Web Automated address, shown on the calibre-web-automated service in the dashboard, and sign in as `admin` with the admin password you chose at install.",
    "Choose **Upload** (the book with a plus, at the right of the top bar) and pick one or more ebook files. Calibre-Web Automated converts them to EPUB if needed and adds them to your library within a minute; choose **Refresh Library** (the circling arrows) if a book doesn't show up.",
    "Open a book and choose **Read in Browser**, or **Download EPUB** to read it elsewhere.",
    "Add the people you share with under **Settings** (the tools icon in the top bar) → **Add New User**, and point an ebook app with OPDS, such as KOReader, Moon+ Reader or Panels, at your address with `/opds` on the end.",
  ],
  faqs: [
    {
      q: "Is self-hosted Calibre-Web Automated free?",
      a: "Yes. Calibre-Web Automated is free software under the GPL-3.0 license, as are Calibre-Web and Calibre, which it builds on, with no paid features or account with a company. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "How is it different from Calibre-Web?",
      a: "Calibre-Web Automated is Calibre-Web with Calibre built in and an import pipeline on top. Stock Calibre-Web needs a library made in the Calibre desktop app and only shows what's in it. Calibre-Web Automated creates the library itself, imports whatever you upload, converts it to your target format, fetches metadata on import, writes cover and metadata edits into the book files, finds duplicates and keeps a backup of every original it changed. It also adds KOReader progress sync, Magic Shelves and reading stats.",
    },
    {
      q: "What is the default Calibre-Web login?",
      a: "A plain Calibre-Web or Calibre-Web Automated starts with the user `admin` and the password `admin123`, and never asks you to change it. This template gives the admin the password you enter at install before the app starts, so that login never works on your instance. The install value is used once: change your password later under your profile, and a redeploy leaves it alone.",
    },
    {
      q: "How do I get my books in?",
      a: "Choose **Upload** in the top bar and pick files; you can select many at once. They go to the ingest folder on the `calibre-web-automated-ingest` volume, and Calibre-Web Automated imports each one, converts it if needed, and removes it from the folder. It reads EPUB, MOBI, AZW3, PDF, CBZ, CBR, DOCX, FB2 and about twenty more formats. Under **Settings** (the tools icon in the top bar) → **CWA Settings** you choose the target format, which formats to keep as they are, and whether to fetch metadata on import. The originals it changed are kept in `/config/processed_books` on the `calibre-web-automated-data` volume.",
    },
    {
      q: "Can I bring my existing Calibre library?",
      a: "Not through the web page in one go: Ployz gives the app a volume, not a folder on your computer, and there's no file manager in this template. Upload your books with **Upload** instead, a batch at a time; Calibre-Web Automated reads the metadata embedded in each file and can fetch the rest. Shelves, reading progress and custom columns from another library don't come along this way.",
    },
    {
      q: "Can I sync my Kobo?",
      a: "Yes. Under **Settings** (the tools icon in the top bar) → **Edit Basic Configuration** → **Feature Configuration**, turn on **Enable Kobo sync** and choose **Save**. Then open your profile from your name at the top right, choose **Create/View** next to **Kobo Sync Token**, and put the address it shows into the `api_endpoint` line of `Kobo eReader.conf` on the Kobo. Your library, shelves and reading progress then sync when the Kobo syncs.",
    },
    {
      q: "Does it work with KOReader?",
      a: "Yes, two ways. Add your address with `/opds` on the end as an OPDS catalog in KOReader to browse and download books. For reading progress, open your address with `/kosync` on the end: it has the Calibre-Web Automated sync plugin for KOReader and the steps to install it, and it signs in with your Calibre-Web Automated user.",
    },
    {
      q: "Can I send books to my Kindle?",
      a: "Yes, once you set up email. Add an SMTP server under **Settings** → **Edit Email Server Settings**, put your Kindle's address in your profile, and approve the sending address in your Amazon account. Then **Send to eReader** on a book emails it, and Calibre-Web Automated can send new books on its own after import. The template sets up no email, so until then Send to eReader and password resets don't work.",
    },
    {
      q: "Who can sign in?",
      a: "Calibre-Web Automated keeps its own users: the `admin` account and anyone the admin adds under **Settings** → **Add New User**, each with their own permissions, shelves and progress. Public sign-up is off. There's no Ployz login in front of it, because ebook apps, Kobos and KOReader sign in with Calibre-Web Automated users. The admin changes anyone's password by choosing their name under **Users** on the **Settings** page; with no email set up, there's no reset by email, so keep the admin password in a password manager.",
    },
    {
      q: "How much disk does it use?",
      a: "The `calibre-web-automated-library` volume starts at 20 GB, enough for thousands of ebooks or a few hundred comics. `calibre-web-automated-data` has 5 GB for settings, logs and the backups of processed originals, and `calibre-web-automated-ingest` 5 GB for uploads waiting to import. Grow a volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard, while the app keeps running.",
    },
    {
      q: "How is this different from Calibre-Web Automated's Docker Compose?",
      a: "It runs the same official `crocodilestick/calibre-web-automated` image, with the config, library and ingest folders on volumes. Ployz adds the https address, health checks, deploys from the dashboard and an admin password you choose at install, so there's no reverse proxy or bind mount to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the calibre-web-automated service in the dashboard and point its DNS at your server, then use that address in your ebook apps and on your Kobo.",
    },
    {
      q: "How do I back up Calibre-Web Automated?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `calibre-web-automated-library` and `calibre-web-automated-data` volumes to it: see [Back up volumes](/docs/services/backups). Restore them together, since your users and shelves are in one and your books in the other.",
    },
  ],
  pairsWith: ["audiobookshelf", "jellyfin", "navidrome"],
  license: "GPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 172,
    services: {
      "calibre-web-automated": 172,
    },
    diskMb: 4,
  },
};
