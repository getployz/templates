import { config, group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 2;
const folders = ["/media/Movies", "/media/Shows", "/media/Music"];

const filesConfig = `http:
  port: 80
server:
  disableUpdateCheck: true
  sources:
    - path: /srv
      name: Media
      config:
        defaultEnabled: true
auth:
  methods:
    noauth: true
    password:
      enabled: false
`;

/**
 * FileBrowser runs as UID 1000 and Jellyfin as root. Jellyfin creates the library folders and hands them to UID 1000
 * before it starts, so the volume is never empty when FileBrowser first mounts it, and uploads can write there.
 */
const jellyfin = service("jellyfin", {
  image: "jellyfin/jellyfin:12",
  template: { id: "jellyfin", version },
  healthcheck: { path: "/health", port: 8096, timeoutSeconds: 120 },
  public: { port: 8096 },
  startCommand: ["sh", "-c", `mkdir -p ${folders.join(" ")} && chown 1000:1000 /media ${folders.join(" ")} && exec /jellyfin/jellyfin`],
  replaceEntrypoint: true,
  env: {
    JELLYFIN_PublishedServerUrl: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

const files = service("files", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: true, appAuthOff: "`auth.methods.noauth: true` in its config.yaml turns FileBrowser's own login off." },
  after: ["jellyfin"],
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
  },
});

export default template({
  id: "jellyfin",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "12",
  name: "Jellyfin",
  description: "Your own media server for movies, shows and music, with a file manager to upload them.",
  category: "media",
  icon: "jellyfin",
  services: [jellyfin, files],
  volumes: [
    volume("config", [{ service: "jellyfin", path: "/config" }], { sizeGb: 5 }),
    volume("cache", [{ service: "jellyfin", path: "/cache" }], { sizeGb: 5 }),
    volume("media", [{ service: "jellyfin", path: "/media" }, { service: "files", path: "/srv" }], { sizeGb: 25, sharedWrites: true }),
  ],
  configs: [config("files-config", [{ name: "config.yaml", content: filesConfig }], [{ service: "files", path: "/etc/filebrowser" }])],
  groups: [group("Jellyfin", ["jellyfin", "files"])],
});

export const meta: TemplateMeta = {
  tags: ["jellyfin", "media server", "plex alternative", "movies", "tv shows", "music", "streaming", "media"],
  website: "https://jellyfin.org",
  repository: "https://github.com/jellyfin/jellyfin",
  docs: "https://jellyfin.org/docs/",
  author: "getployz",
  primaryKeyword: "jellyfin docker",
  secondaryKeywords: ["jellyfin docker compose", "self host jellyfin", "jellyfin server", "jellyfin hosting", "deploy jellyfin", "plex alternative"],
  title: "Self-host Jellyfin with Docker: a free Plex alternative",
  summary: "Stream your own movies, shows and music with Jellyfin on a server you rent, with a web file manager to upload them. A free Plex alternative.",
  about:
    "Jellyfin is a free media server. Put your movies, TV shows and music on it, and it sorts them into libraries with posters, descriptions and subtitles, then streams them to a browser, a phone, a smart TV or a Kodi box. It has no paid tier, no account with a company and no tracking.\n\nThis template runs Jellyfin from its official Docker image, with its settings, cache and media on volumes on your server. Next to it runs FileBrowser Quantum, a web file manager behind your Ployz login, so you can upload videos and music to the media volume from your browser, with no SSH or file sync to set up.",
  replaces: [
    {
      name: "Plex Pass",
      url: "https://www.plex.tv/plans/",
      price: "$6.99 a month",
    },
    {
      name: "Plex Remote Watch Pass",
      url: "https://www.plex.tv/plans/",
      price: "$2.99 a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. Jellyfin itself needs about 1 GB of memory; the CPU matters when Jellyfin has to convert a video a device can't play. Pick a server with more disk, or attach a bigger one, for a real library.",
  },
  firstSteps: [
    "Open your Jellyfin address, shown on the jellyfin service in the dashboard, and go through Jellyfin's setup wizard. Create the admin user; whoever finishes the wizard first becomes the admin, so do it right after the deploy.",
    "On the wizard's **Set up your media libraries** step, choose **Add Media Library**, pick **Movies**, add the folder `/media/Movies` and choose **OK**. `Shows` and `Music` folders are there too, for more libraries. Finish the wizard and sign in.",
    "Open the jellyfin-files service's address and choose **Continue with Ployz**. You land in FileBrowser on your media, with the same **Movies**, **Shows** and **Music** folders. Open **Movies**, choose **File actions** → **Upload** and pick a video.",
    "Back in Jellyfin, go to **Dashboard** → **Libraries** → **Scan All Libraries**. The video shows up under **Movies** on the home page; open it and press **Play** to watch in your browser. Then install a Jellyfin app on your phone or TV and sign in with your Jellyfin address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Jellyfin free?",
      a: "Yes. Jellyfin is free software under the GPL-2.0 license, with no paid features, subscriptions or account with a company. FileBrowser Quantum is free under Apache-2.0. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "Where do my movies go, and how do I get them onto the server?",
      a: "On the `jellyfin-media` volume. Jellyfin sees it at `/media`, with `Movies`, `Shows` and `Music` folders made for you, and FileBrowser shows the same volume as **Media**. Open the jellyfin-files service's address, sign in with **Continue with Ployz**, open a folder and drag files in or choose **Upload**. Files you upload are in Jellyfin's library at the next scan; run one now from **Dashboard** → **Libraries** → **Scan All Libraries**. Name them the way Jellyfin expects, such as `Movies/Big Buck Bunny (2008)/Big Buck Bunny (2008).mp4`, so it finds the right poster: see Jellyfin's [naming guide](https://jellyfin.org/docs/general/server/media/movies).",
    },
    {
      q: "Can I point Jellyfin at a folder that's already on my server?",
      a: "Not directly. Ployz gives services volumes, not folders on the server's own disk, so your library lives on the `jellyfin-media` volume. Copy it in through FileBrowser, or with any tool that can reach the jellyfin-files service.",
    },
    {
      q: "Who can sign in?",
      a: "Jellyfin keeps its own users: the admin you create in the setup wizard, and anyone the admin adds under **Dashboard** → **Users**. There's no Ployz login in front of Jellyfin, because TV, phone and Kodi apps sign in with Jellyfin accounts. FileBrowser is the other way round: its own login is off, and only members of your Ployz organization reach it through **Continue with Ployz**. Any service on your Servers, in any project, can reach FileBrowser on its private address without a login and read or change your media, so run only services you trust there.",
    },
    {
      q: "Does hardware transcoding work?",
      a: "No. Ployz doesn't pass a server's GPU or `/dev/dri` into containers, so Jellyfin converts video on the CPU. Most browsers and apps play common H.264 and AAC files directly, with no conversion. A 4K or HEVC file that a device can't play has to be converted, which a small server may not manage in real time; pick a server with more CPU cores, or keep versions in a format your devices play.",
    },
    {
      q: "How much disk does it use?",
      a: "The `jellyfin-media` volume starts at 25 GB, and `jellyfin-config` and `jellyfin-cache` at 5 GB each, so the template fits beside other apps on a small server. Grow the media volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard, while Jellyfin keeps running. The `jellyfin-cache` volume holds images and transcoding scratch files Jellyfin can make again.",
    },
    {
      q: "Can I watch away from home?",
      a: "Yes. Jellyfin gets its own HTTPS address on the internet, so the web app and the Jellyfin apps work from anywhere, with no VPN or port forwarding. Enter that address as the server in each app.",
    },
    {
      q: "How is this different from Jellyfin's Docker Compose?",
      a: "It runs the same official `jellyfin/jellyfin` image, on the 12 line so it picks up fixes on each deploy, with its config, cache and media on volumes. Ployz adds the https address, health checks, deploys from the dashboard and a file manager for uploads, so there's no reverse proxy or bind mount to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the jellyfin service in the dashboard and point its DNS at your server, then use that address in your apps.",
    },
    {
      q: "How do I back up Jellyfin?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `jellyfin-config` volume to it, with your users, libraries and watch history: see [Back up volumes](/docs/services/backups). Ployz doesn't back up a volume with shared writes, so `jellyfin-media`, which Jellyfin and FileBrowser share, isn't in those backups. Keep your own copy of your media files elsewhere.",
    },
  ],
  pairsWith: ["immich", "nextcloud"],
  license: "GPL-2.0-only",
  verified: "2026-12-16",
};
