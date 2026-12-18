import { config, group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const folders = ["/library/Manga", "/library/Comics", "/library/Books"];

/**
 * FileBrowser runs as UID 1000 and Kavita as root, so Kavita makes the library folders and hands them to UID 1000 before
 * it starts, and uploads can write there. Kavita writes every password-reset and invite link to its console at its
 * highest level, whether or not email is set up, so the console drops those lines; its own log file on the data volume
 * keeps them for the admin.
 */
const start = `mkdir -p ${folders.join(" ")}
chown 1000:1000 /library ${folders.join(" ")}
trap 'kill -TERM "$pid" 2>/dev/null' TERM INT
/entrypoint.sh > >(exec grep --line-buffered -v "Email Link for") 2>&1 &
pid=$!
wait "$pid"; status=$?
while kill -0 "$pid" 2>/dev/null; do wait "$pid"; status=$?; done
wait
exit "$status"
`;

const filesConfig = `http:
  port: 80
server:
  disableUpdateCheck: true
  sources:
    - path: /srv
      name: Library
      config:
        defaultEnabled: true
auth:
  methods:
    noauth: true
    password:
      enabled: false
`;

const kavita = service("kavita", {
  image: "jvmilazz0/kavita:0.9.2.0",
  template: { id: "kavita", version },
  healthcheck: { path: "/api/health", port: 5000, timeoutSeconds: 120 },
  public: { port: 5000 },
  startCommand: ["bash", "/etc/kavita-ployz/start.sh"],
  replaceEntrypoint: true,
});

const files = service("files", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: true, appAuthOff: "`auth.methods.noauth: true` in its config.yaml turns FileBrowser's own login off." },
  after: ["kavita"],
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
  },
});

export default template({
  id: "kavita",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.9",
  name: "Kavita",
  description: "Your own reading server for manga, comics and ebooks, with a web reader, OPDS and Kobo sync, and a file manager to upload them.",
  category: "media",
  icon: "kavita",
  services: [kavita, files],
  volumes: [
    volume("data", [{ service: "kavita", path: "/kavita/config" }], { sizeGb: 5 }),
    volume("library", [{ service: "kavita", path: "/library" }, { service: "files", path: "/srv" }], { sizeGb: 25, sharedWrites: true }),
  ],
  configs: [
    config("start", [{ name: "start.sh", content: start }], [{ service: "kavita", path: "/etc/kavita-ployz" }]),
    config("files-config", [{ name: "config.yaml", content: filesConfig }], [{ service: "files", path: "/etc/filebrowser" }]),
  ],
  groups: [group("Kavita", ["kavita", "files"])],
});

export const meta: TemplateMeta = {
  tags: ["kavita", "manga", "comics", "ebooks", "reading server", "opds", "komga alternative", "media"],
  website: "https://www.kavitareader.com",
  repository: "https://github.com/Kareadita/Kavita",
  docs: "https://wiki.kavitareader.com",
  author: "getployz",
  primaryKeyword: "kavita docker",
  secondaryKeywords: ["kavita docker compose", "self host kavita", "kavita server", "self hosted manga server", "self hosted comic server", "komga alternative"],
  title: "Self-host Kavita with Docker: your own manga, comic and ebook server",
  summary: "Read your manga, comics and ebooks anywhere with Kavita on a server you rent, with a web file manager to upload them and progress synced per reader.",
  about:
    "Kavita is a reading server for the manga, comics and ebooks you own. It reads CBZ, CBR, CB7, ZIP, RAR, EPUB, PDF and image folders, groups them into series and volumes with covers and metadata, and opens them in a fast web reader made for each kind: page by page or webtoon scroll for manga, double pages for comics, and a styled reader for EPUB. Each user has their own progress, want-to-read list, collections, reading lists and ratings, and reading apps connect over OPDS, while Kobo e-readers sync with it directly.\n\nThis template runs Kavita from its official Docker image, with its database on one volume and your library on another. Next to it runs FileBrowser Quantum, a web file manager behind your Ployz login, so you can upload series to the library from your browser, with no SSH or file sync to set up. Kavita brings no books of its own: it reads the files you own.",
  minServer: {
    cpus: 1,
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and fits beside other apps. Kavita needs a few hundred MB of memory, more while it scans a large library. The disk is what grows: a manga volume is often 50 to 150 MB, so size the disk from your collection.",
  },
  firstSteps: [
    "Open your Kavita address, shown on the kavita service in the dashboard, and create the admin account on Kavita's **Register** screen. Whoever fills in this form first becomes the admin, so do it right after the deploy.",
    "Open the kavita-files service's address and choose **Continue with Ployz**. You land in FileBrowser on your **Library** with the folders `Manga`, `Comics` and `Books`. Open one, make a folder per series with **File actions** → **New folder**, open it and choose **File actions** → **Upload**, or drag the files in.",
    "Back in Kavita, choose **Add Library** on the home page. Name it, keep or change its **Type** (such as **Manga**) and choose **Next**, then **Choose a folder** → `/library` → `Manga` → **Select**, and **Next** until you can **Save**. Kavita scans the folder; open a series and choose **Read**.",
    "Add the people you share with under **Settings** → **Users** → **Invite**, and copy the invite link Kavita shows to send it yourself. For a reading app, copy the OPDS address from **Settings** → **Auth Keys / OPDS** into Panels, Chunky, Paperback or KOReader.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kavita free?",
      a: "Yes. Kavita is free software under the GPL-3.0 license, with no limit on users or books. FileBrowser Quantum is free under Apache-2.0. Kavita+ is an optional paid add-on for metadata from AniList and other sites, scrobbling and recommendations; everything in this template works without it. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "What can Kavita read?",
      a: "Manga, comics, webtoons, ebooks and light novels you own as files: CBZ, CBR, CB7, ZIP, RAR, 7z and folders of images, EPUB and PDF. It reads ComicInfo.xml and EPUB metadata for titles, writers, genres and reading order. It doesn't read MOBI or AZW3; convert those to EPUB first, for example with Calibre-Web Automated.",
    },
    {
      q: "Where do my files go, and how do I get them onto the server?",
      a: "On the `kavita-library` volume. Kavita reads it at `/library`, and FileBrowser shows the same volume as **Library**. Open the kavita-files service's address, sign in with **Continue with Ployz**, and drag folders in or choose **File actions** → **Upload**. Kavita expects one folder per series inside a library folder, such as `Manga/One Piece/One Piece v01.cbz`, and its file names to carry the volume or chapter. Kavita watches the folders and scans new files, or choose **Scan** on a library to scan now.",
    },
    {
      q: "Which apps work with Kavita?",
      a: "Kavita's own web reader works in any browser, phones and tablets included, and you can add it to your home screen. Reading apps that speak OPDS connect with the OPDS address from **Settings** → **Auth Keys / OPDS**: Panels and Chunky on iPad, Paperback, Mihon (with the Kavita extension), KOReader and Moon+ Reader. Kobo e-readers sync books and progress with Kavita directly, set up under **Settings** → **Kobo Sync** once the admin puts your `https://` address in **Settings** → **General** → **Host Name**.",
    },
    {
      q: "Who can sign in?",
      a: "Kavita keeps its own users: the admin you create on the first screen, and anyone the admin invites under **Settings** → **Users**, each with their own libraries, progress and age rating limits. There's no public sign-up. There's no Ployz login in front of Kavita, because reading apps sign in with Kavita users. FileBrowser is the other way round: its own login is off, and only members of your Ployz organization reach it through **Continue with Ployz**. Any service on your Servers, in any project, can reach FileBrowser on its private address without a login and read or change your library, so run only services you trust there.",
    },
    {
      q: "Why does the invite link start with http://?",
      a: "Kavita builds invite links from the address it was reached on and doesn't see that Ployz served it over HTTPS. The link still works: Ployz sends `http://` on to the same `https://` address. To have Kavita write `https://` links, put your full address, such as `https://kavita.example.com`, in **Settings** → **General** → **Host Name**.",
    },
    {
      q: "I forgot my password. Does Kavita send a reset email?",
      a: "Not until you set up email under **Settings** → **Email**; the template sets up none, and **Forgot password** then says email isn't enabled. Until then an admin changes any user's password under **Settings** → **Users**, so keep the admin password in a password manager. Kavita also writes every reset and invite link to its console; the template drops those lines from the service's logs in the dashboard, and only Kavita's own log file on the `kavita-data` volume keeps them, which the admin downloads with **Download Logs** under **Settings** → **Tasks**.",
    },
    {
      q: "How much disk does it use?",
      a: "The `kavita-library` volume starts at 25 GB, enough for a couple of hundred manga volumes or a few thousand ebooks, and `kavita-data` has 5 GB for the database, covers, bookmarks and logs. Grow the library volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard, while Kavita keeps running.",
    },
    {
      q: "How is this different from Kavita's Docker Compose?",
      a: "It runs the same official `jvmilazz0/kavita` image, with its config and your library on volumes. Ployz adds the https address, health checks, deploys from the dashboard and a file manager for uploads, so there's no reverse proxy or bind mount to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the kavita service in the dashboard and point its DNS at your server, then use that address in your reading apps.",
    },
    {
      q: "How do I back up Kavita?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `kavita-data` volume to it, with your users, progress, collections and reading lists: see [Back up volumes](/docs/services/backups). Ployz doesn't back up a volume with shared writes, so `kavita-library`, which Kavita and FileBrowser share, isn't in those backups. Keep your own copy of your files elsewhere.",
    },
  ],
  pairsWith: ["calibre-web-automated", "audiobookshelf", "jellyfin"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 365,
    services: {
      kavita: 327,
      files: 38,
    },
    diskMb: 2,
  },
};
