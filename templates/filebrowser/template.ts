import { config, group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const settings = `http:
  port: 80
  trustProxyHeaders: true
  trustedProxies: [10.210.0.0/16, fdcd::/16]
server:
  disableUpdateCheck: true
  sources:
    - path: /home/filebrowser/data/files
      name: Files
      config:
        defaultEnabled: true
auth:
  methods:
    password:
      enabled: false
    proxy:
      enabled: true
      header: X-Filebrowser-User
userDefaults:
  account:
    permissions:
      admin: true
      api: true
      share: true
      realtime: true
`;

/**
 * The image runs as UID 1000 and owns /home/filebrowser/data, so Docker's copy-up hands the empty volume to that user
 * at its first mount. The files live in a folder inside the volume, next to FileBrowser's database, which the start
 * command makes before FileBrowser starts, because FileBrowser doesn't create a missing source folder. The working
 * directory stays /home/filebrowser: FileBrowser panics when it starts from another one.
 */
const app = service("filebrowser", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  template: { id: "filebrowser", version },
  replaceEntrypoint: true,
  startCommand: ["sh", "-c", "mkdir -p data/files && exec ./filebrowser"],
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: { userHeader: "X-Filebrowser-User", open: ["/public/*", "/dav/*"] } },
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
  },
});

export default template({
  id: "filebrowser",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "2",
  name: "File Browser Quantum",
  description: "A fast web file manager for your server: upload, preview, search and share files from the browser, behind your Ployz login.",
  category: "storage",
  icon: "filebrowser",
  services: [app],
  volumes: [volume("filebrowser-data", [{ service: "filebrowser", path: "/home/filebrowser/data" }], { sizeGb: 25 })],
  configs: [config("settings", [{ name: "config.yaml", content: settings }], [{ service: "filebrowser", path: "/etc/filebrowser" }])],
  groups: [group("File Browser Quantum", ["filebrowser"])],
});

export const meta: TemplateMeta = {
  tags: ["filebrowser", "file browser", "file manager", "file sharing", "webdav", "cloud storage", "dropbox alternative", "storage"],
  website: "https://filebrowserquantum.com",
  repository: "https://github.com/gtsteffaniak/filebrowser",
  docs: "https://filebrowserquantum.com/en/docs/",
  author: "getployz",
  primaryKeyword: "filebrowser docker",
  secondaryKeywords: [
    "filebrowser quantum",
    "self hosted file browser",
    "filebrowser docker compose",
    "web file manager",
    "self hosted file sharing",
    "filebrowser alternative",
  ],
  title: "Self-host File Browser Quantum with Docker: a web file manager",
  summary: "Run File Browser Quantum on your own server: upload, preview, search and share files from any browser, with share links and WebDAV, behind your Ployz login.",
  about:
    "File Browser Quantum is a web file manager. Open its address and you get your files in a fast, modern interface: upload by drag and drop, make folders, move, rename and delete, preview photos, videos, music, PDFs and office documents, edit text files, search by name across everything, and send anyone a share link, with an optional password and expiry date, that works without an account.\n\nIt's the maintained fork of the original File Browser (filebrowser/filebrowser), whose repository was archived in 2026, rebuilt by Graham Steffaniak with real-time search indexing, better previews, and share links. This template runs it from its official Docker image with your files and its database on one volume on your server. It signs people in with their Ployz login, so there's no password to set up, and share links and WebDAV stay reachable for people and apps outside your organization.",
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
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026, and fits beside other apps. File Browser Quantum is one small Go program and needs little memory, a bit more while it indexes a large folder. The disk is what grows: size it from how much you plan to store, or attach a Hetzner volume.",
  },
  firstSteps: [
    "Open your File Browser address, shown on the filebrowser service in the dashboard, and choose **Continue with Ployz**. File Browser signs you in with your Ployz user, so there's no password to set, and opens your empty **Files** folder.",
    "Drag files or a folder onto the page, or choose **File actions** → **Upload** in the sidebar. They land on the `filebrowser-data` volume on your server.",
    "Click a photo, video, PDF or text file to preview or edit it, and use the search bar to find a file by name.",
    "Right-click a file or folder and choose **Share** to get a link. Anyone with the link can open or download it without a Ployz account; add a password or expiry date if you like.",
  ],
  faqs: [
    {
      q: "Is self-hosted File Browser Quantum free?",
      a: "Yes. File Browser Quantum is free software under the Apache-2.0 license, with no paid tier or account with a company. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "How is File Browser Quantum different from File Browser?",
      a: "It began as a fork of the original File Browser (filebrowser/filebrowser), whose repository was archived in 2026, so it no longer gets fixes. Quantum is actively developed: it keeps a real-time index of your files for instant search, previews office documents and videos, has share links with passwords and expiry, multiple sources, and sign-in from a proxy, OIDC or LDAP. The interface looks familiar if you used the original.",
    },
    {
      q: "Who can sign in?",
      a: "Members of your Ployz organization, through **Continue with Ployz**. File Browser's own password login is off: each person gets a File Browser user named after their Ployz email the first time they come in, with full access to the **Files** folder and its admin settings. Share links (`/public/…`) and WebDAV (`/dav/…`) skip the Ployz login, because they have their own checks: a share's secret link and optional password, and a File Browser API token. Any service on your Servers, in any project, can reach File Browser on its private address and claim to be any user, so run only services you trust there.",
    },
    {
      q: "How do I share a file with someone outside my organization?",
      a: "Right-click it (or select it and open the menu) and choose **Share**. You get a link under your File Browser address that works without a Ployz login, and you can set a password, an expiry date and whether people may upload. Manage your links under **Settings** → **Share settings**, where you can also delete one to stop it working.",
    },
    {
      q: "Can I mount it as a network drive with WebDAV?",
      a: "Yes. Create a token under **Settings** → **API Tokens**, then connect your WebDAV client to `https://<your address>/dav/Files/`, with the token as the password; File Browser ignores the user name, so your email is fine. WebDAV skips the Ployz login, so the token is what protects it: keep it secret, and delete it in File Browser to revoke it.",
    },
    {
      q: "Where are my files stored, and how much space is there?",
      a: "On the `filebrowser-data` volume, 25 GB to start, in its `files` folder next to File Browser's database. Grow it any time under the volume's **Settings** → **Storage limit** → **Grow** in the dashboard while File Browser keeps running. The space shown in File Browser is the volume's.",
    },
    {
      q: "Can File Browser show files from my other apps?",
      a: "Not from this template: Ployz gives each volume to the services of one template. The Navidrome, Jellyfin and Airflow templates bring their own File Browser next to the app, sharing the app's volume, so you can upload music, videos or DAGs from the browser.",
    },
    {
      q: "How is this different from File Browser Quantum's Docker Compose?",
      a: "It runs the same official `ghcr.io/gtsteffaniak/filebrowser` image on its `2-stable` track, with a config file you can edit in the dashboard. Ployz adds the https address, the login in front, health checks and deploys from the dashboard, so there's no reverse proxy, bind mount or `chown` to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the filebrowser service in the dashboard and point its DNS at your server. New share links use the address you open File Browser on.",
    },
    {
      q: "How do I back up my files?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `filebrowser-data` volume to it, with your files, users and share links: see [Back up volumes](/docs/services/backups).",
    },
  ],
  pairsWith: ["cloudreve", "nextcloud", "seafile", "immich"],
  license: "Apache-2.0",
  verified: "2026-12-18",
};
