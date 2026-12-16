import { config, group, hex, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 2;

const filesConfig = `http:
  port: 80
server:
  disableUpdateCheck: true
  sources:
    - path: /srv
      name: Music
      config:
        defaultEnabled: true
auth:
  methods:
    noauth: true
    password:
      enabled: false
`;

/**
 * FileBrowser runs as UID 1000 and Navidrome as root. Navidrome leaves a hidden file in the music folder and hands the
 * folder to UID 1000 before it starts. Docker copies an image's folder owner onto an empty volume at its first mount,
 * so the volume must not be empty when FileBrowser first mounts it, or uploads can't write there.
 */
const navidrome = service("navidrome", {
  image: "deluan/navidrome:0.65.0",
  template: { id: "navidrome", version },
  healthcheck: { path: "/ping", port: 4533, timeoutSeconds: 60 },
  public: { port: 4533 },
  startCommand: ["sh", "-c", "touch /music/.ployz && chown 1000:1000 /music /music/.ployz && exec /app/navidrome"],
  replaceEntrypoint: true,
  env: {
    ND_PASSWORDENCRYPTIONKEY: hex(32),
  },
});

const files = service("files", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: true, appAuthOff: "`auth.methods.noauth: true` in its config.yaml turns FileBrowser's own login off." },
  after: ["navidrome"],
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
  },
});

export default template({
  id: "navidrome",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.65",
  name: "Navidrome",
  description: "Your own music streaming server, a Spotify alternative for your own library, with a file manager to upload it.",
  category: "media",
  icon: "navidrome",
  services: [navidrome, files],
  volumes: [
    volume("data", [{ service: "navidrome", path: "/data" }], { sizeGb: 5 }),
    volume("music", [{ service: "navidrome", path: "/music" }, { service: "files", path: "/srv" }], { sizeGb: 25, sharedWrites: true }),
  ],
  configs: [config("files-config", [{ name: "config.yaml", content: filesConfig }], [{ service: "files", path: "/etc/filebrowser" }])],
  groups: [group("Navidrome", ["navidrome", "files"])],
});

export const meta: TemplateMeta = {
  tags: ["navidrome", "music", "music server", "subsonic", "spotify alternative", "streaming", "media"],
  website: "https://www.navidrome.org",
  repository: "https://github.com/navidrome/navidrome",
  docs: "https://www.navidrome.org/docs/",
  author: "getployz",
  primaryKeyword: "navidrome docker",
  secondaryKeywords: ["navidrome docker compose", "self host navidrome", "navidrome server", "subsonic server", "self hosted music streaming", "spotify alternative"],
  title: "Self-host Navidrome with Docker: your own music streaming server",
  summary: "Stream your own music library from anywhere with Navidrome on a server you rent, with a web file manager to upload it. A self-hosted Spotify alternative.",
  about:
    "Navidrome streams your own music collection to a browser, phone or desktop, much like Spotify does with its catalog. It reads the tags and cover art in your files and sorts them into artists, albums and genres, with playlists, smart playlists, favourites, ratings and multiple users. It speaks the Subsonic API, so dozens of free and paid music apps for iOS, Android and desktop play from it, offline downloads included.\n\nThis template runs Navidrome from its official Docker image, with its database on one volume and your music on another. Next to it runs FileBrowser Quantum, a web file manager behind your Ployz login, so you can upload albums to the music volume from your browser, with no SSH or file sync to set up. Navidrome brings no music of its own: it plays the files you own.",
  replaces: [
    {
      name: "Spotify Premium Individual",
      url: "https://www.spotify.com/us/premium/",
      price: "$12.99 a month",
    },
    {
      name: "Spotify Premium Family",
      url: "https://www.spotify.com/us/premium/",
      price: "$21.99 a month",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and fits beside other apps. Navidrome needs well under 512 MB of memory for a large library. The disk is what grows with your collection: size the disk from your collection's real size, plus a few GB for the system and Navidrome's database.",
  },
  firstSteps: [
    "Open your Navidrome address, shown on the navidrome service in the dashboard, and create the admin user on Navidrome's first screen. Whoever fills in this form first becomes the admin, so do it right after the deploy.",
    "Open the navidrome-files service's address and choose **Continue with Ployz**. You land in FileBrowser on your **Music** folder. Make a folder per artist or album, open it and choose **File actions** → **Upload**, or drag files in.",
    "Back in Navidrome, the new albums show up under **Albums** within a few seconds, as Navidrome watches the music folder. Open one and press **Play** to listen in your browser.",
    "Install a Subsonic app such as Symfonium, Amperfy, substreamer or Feishin, enter your Navidrome address as the server and sign in with your Navidrome user. Add family or friends under **Settings** → **Users**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Navidrome free?",
      a: "Yes. Navidrome is free software under the GPL-3.0 license, with no paid features, subscriptions or account with a company. FileBrowser Quantum is free under Apache-2.0. You pay your hosting provider for the server and its disk. Some Subsonic apps on phones cost a few dollars once.",
    },
    {
      q: "Does Navidrome replace Spotify?",
      a: "It replaces the player and the streaming, not the catalog. Navidrome plays the music you own: ripped CDs, downloads from Bandcamp or Qobuz, or free and Creative Commons music. You get the same library on every device, offline downloads in the apps, playlists, favourites and scrobbling to ListenBrainz or Last.fm, with no ads and no monthly fee.",
    },
    {
      q: "Where does my music go, and how do I get it onto the server?",
      a: "On the `navidrome-music` volume. Navidrome reads it at `/music`, and FileBrowser shows the same volume as **Music**. Open the navidrome-files service's address, sign in with **Continue with Ployz**, and drag folders in or choose **File actions** → **Upload**. Navidrome watches the folder and adds new files a few seconds after they land; to scan now, choose **Activity** (the pulse icon) in Navidrome's top bar, then **Quick** or **Full**. Navidrome builds the library from the files' tags, so tag them first with a tool like MusicBrainz Picard; folder names don't matter.",
    },
    {
      q: "Which apps work with Navidrome?",
      a: "Any app that speaks the Subsonic or OpenSubsonic API. Popular ones are Symfonium and Tempo on Android, Amperfy, play:Sub and substreamer on iPhone, and Feishin and Sonixd on the desktop. Enter your Navidrome address as the server URL and sign in with your Navidrome user and password. Navidrome's own web player works in any browser, phones included.",
    },
    {
      q: "Who can sign in?",
      a: "Navidrome keeps its own users: the admin you create on the first screen, and anyone the admin adds under **Settings** → **Users**. There's no public sign-up. There's no Ployz login in front of Navidrome, because music apps sign in with Navidrome users. FileBrowser is the other way round: its own login is off, and only members of your Ployz organization reach it through **Continue with Ployz**. Any service on your Servers, in any project, can reach FileBrowser on its private address without a login and read or change your music, so run only services you trust there.",
    },
    {
      q: "Can I listen away from home?",
      a: "Yes. Navidrome gets its own HTTPS address on the internet, so the web player and the apps work from anywhere, with no VPN or port forwarding. Navidrome can convert to Opus or MP3 on the fly for a phone on mobile data: set it per player under **Settings** → **Players & API keys**, or in your app's streaming quality setting.",
    },
    {
      q: "How much disk does it use?",
      a: "The `navidrome-music` volume starts at 25 GB, enough for roughly 500 albums as MP3 or 150 as FLAC, and `navidrome-data` at 5 GB for the database, cover art and the transcoding cache. Grow the music volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard, while Navidrome keeps running.",
    },
    {
      q: "I forgot my password. Does Navidrome send a reset email?",
      a: "No. Navidrome sends no mail, so there's no SMTP to set up. The admin changes any user's password under **Settings** → **Users**. Keep your admin password in a password manager.",
    },
    {
      q: "How is this different from Navidrome's Docker Compose?",
      a: "It runs the same official `deluan/navidrome` image, with its database and your music on volumes, and a password encryption key generated for each install. Ployz adds the https address, health checks, deploys from the dashboard and a file manager for uploads, so there's no reverse proxy or bind mount to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the navidrome service in the dashboard and point its DNS at your server, then use that address in your apps.",
    },
    {
      q: "How do I back up Navidrome?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `navidrome-data` volume to it, with your users, playlists, favourites and play counts: see [Back up volumes](/docs/services/backups). Ployz doesn't back up a volume with shared writes, so `navidrome-music`, which Navidrome and FileBrowser share, isn't in those backups. Keep your own copy of your music files elsewhere.",
    },
  ],
  pairsWith: ["jellyfin", "immich", "nextcloud"],
  license: "GPL-3.0-only",
  verified: "2026-12-16",
};
