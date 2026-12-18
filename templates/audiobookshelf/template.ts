import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * Audiobookshelf keeps its SQLite database in CONFIG_PATH and its covers, cache and backups in METADATA_PATH; both sit
 * on one volume so one backup holds them. Audiobooks and podcasts are on their own volumes, which its library dialog
 * picks as folders.
 */
const audiobookshelf = service("audiobookshelf", {
  image: "ghcr.io/advplyr/audiobookshelf:2.39.0",
  template: { id: "audiobookshelf", version },
  healthcheck: { path: "/healthcheck", timeoutSeconds: 120 },
  public: { port: 80 },
  env: {
    PORT: "80",
    CONFIG_PATH: "/data/config",
    METADATA_PATH: "/data/metadata",
  },
});

export default template({
  id: "audiobookshelf",
  version,
  appVersion: "2.39",
  name: "Audiobookshelf",
  description: "Your own audiobook and podcast server, with progress synced across the web player and phone apps.",
  category: "media",
  icon: "audiobookshelf",
  services: [audiobookshelf],
  volumes: [
    volume("data", [{ service: "audiobookshelf", path: "/data" }], { sizeGb: 5 }),
    volume("audiobooks", [{ service: "audiobookshelf", path: "/audiobooks" }], { sizeGb: 20 }),
    volume("podcasts", [{ service: "audiobookshelf", path: "/podcasts" }], { sizeGb: 10 }),
  ],
  groups: [group("Audiobookshelf", ["audiobookshelf"])],
});

export const meta: TemplateMeta = {
  tags: ["audiobookshelf", "audiobooks", "podcasts", "ebooks", "audible alternative", "media server", "media"],
  website: "https://www.audiobookshelf.org",
  repository: "https://github.com/advplyr/audiobookshelf",
  docs: "https://www.audiobookshelf.org/docs",
  author: "getployz",
  primaryKeyword: "audiobookshelf docker",
  secondaryKeywords: [
    "audiobookshelf docker compose",
    "self host audiobookshelf",
    "audiobookshelf server",
    "self hosted audiobook server",
    "self hosted podcast server",
    "audible alternative",
  ],
  title: "Self-host Audiobookshelf with Docker: your own audiobook and podcast server",
  summary:
    "Stream your own audiobooks and podcasts from anywhere with Audiobookshelf on a server you rent, with your place in each book synced to your phone.",
  about:
    "Audiobookshelf is a server for the audiobooks, ebooks and podcasts you own. It sorts your files into a library with covers, authors, series and chapters, fetches missing details from Audible, Google Books and other sources, and plays them in a browser or its phone apps, remembering where each person stopped. It also subscribes to podcasts by RSS and downloads new episodes on a schedule, so your shows live on your own server.\n\nThis template runs Audiobookshelf from its official Docker image. Its database, covers and backups are on one volume, and your audiobooks and podcasts each have their own. You upload books from Audiobookshelf's own web page, with no SSH or file sync to set up.",
  replaces: [
    {
      name: "Audible Premium Plus",
      url: "https://www.audible.com/ep/memberbenefits",
      price: "$14.95 a month",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and fits beside other apps. Audiobookshelf itself needs a few hundred MB of memory. The disk is what grows with your library: a typical audiobook is 200 MB to 1 GB, so size the disk from your collection.",
  },
  firstSteps: [
    "Open your Audiobookshelf address, shown on the audiobookshelf service in the dashboard. On **Initial Server Setup**, pick the root user's name and password and choose **Submit**, then sign in. Whoever fills in this form first becomes the root user, so do it right after the deploy.",
    "Audiobookshelf opens on **Libraries**. Choose **Add your first library**, name it Audiobooks, keep the **Books** media type, add the folder `/audiobooks` and choose **Create**. Make a second one of type **Podcasts** on `/podcasts` if you listen to podcasts, then choose **Add** in its sidebar to subscribe to a show.",
    "Choose **Upload** in the top bar, pick the Audiobooks library and its `/audiobooks` folder, then drag in a book's folder or its audio files and choose **Upload**. The book shows up on the library's shelf; open it and press **Play**.",
    "Install the Audiobookshelf app on your phone, enter your Audiobookshelf address as the server and sign in with your user. Your place in each book syncs between the app and the browser. Add family or friends under **Settings** → **Users**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Audiobookshelf free?",
      a: "Yes. Audiobookshelf is free software under the GPL-3.0 license, with no paid features, subscriptions or account with a company. Its phone apps are free too. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "Does Audiobookshelf replace Audible?",
      a: "It replaces the player and the library, not the store. Audiobookshelf plays the audiobooks you own as files: DRM-free purchases from shops like Libro.fm or Downpour, ripped CDs, or free LibriVox recordings. Books from Audible's app are locked to Audible. You get one library on every device, with your place in each book, bookmarks, sleep timer and playback speed, and no monthly fee.",
    },
    {
      q: "Where do my audiobooks go, and how do I get them onto the server?",
      a: "On the `audiobookshelf-audiobooks` volume, which Audiobookshelf sees as `/audiobooks`. Choose **Upload** in Audiobookshelf's top bar, pick the library and folder, and drag in files or whole folders; a folder per book (or `Author/Book`) keeps them apart. Audiobookshelf watches the folder and adds each book as it lands. It reads M4B, MP3, M4A, FLAC, Opus and more, plus EPUB, PDF and comic ebooks. Podcast episodes it downloads go to the `audiobookshelf-podcasts` volume, seen as `/podcasts`.",
    },
    {
      q: "How do I add a podcast?",
      a: "Create a library of type **Podcasts** on the `/podcasts` folder, open it and choose **Add** in the sidebar, then look the show up by name or paste its RSS feed URL. Pick the show and choose **Submit** to subscribe; tick **Auto Download Episodes** first to get new episodes as they come out. Then choose **Find Episodes** on the show to download older ones.",
    },
    {
      q: "Which apps work with Audiobookshelf?",
      a: "Audiobookshelf's own app is on the Google Play Store for Android; its iOS app is in beta. On iPhone, third-party apps such as ShelfPlayer and Plappa connect to Audiobookshelf too. Enter your Audiobookshelf address as the server and sign in with your Audiobookshelf user. The web player works in any browser, phones included, and can cast to Chromecast.",
    },
    {
      q: "Who can sign in?",
      a: "Audiobookshelf keeps its own users: the root user you create on the first screen, and anyone the root or an admin adds under **Settings** → **Users**, each with their own progress and permissions. There's no public sign-up. There's no Ployz login in front of Audiobookshelf, because its phone apps sign in with Audiobookshelf users.",
    },
    {
      q: "I forgot my password. Does Audiobookshelf send a reset email?",
      a: "No. Audiobookshelf has no password reset by email; its email settings only send ebooks to an e-reader. The root user or an admin changes any user's password under **Settings** → **Users**. Keep the root password in a password manager.",
    },
    {
      q: "How much disk does it use?",
      a: "The `audiobookshelf-audiobooks` volume starts at 20 GB, enough for roughly 40 audiobooks, `audiobookshelf-podcasts` at 10 GB, and `audiobookshelf-data` at 5 GB for the database, covers, cache and Audiobookshelf's own backups. Grow a volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard, while Audiobookshelf keeps running.",
    },
    {
      q: "How is this different from Audiobookshelf's Docker Compose?",
      a: "It runs the same official `ghcr.io/advplyr/audiobookshelf` image, with its config, metadata, audiobooks and podcasts on volumes. Ployz adds the https address, health checks and deploys from the dashboard, so there's no reverse proxy or bind mount to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the audiobookshelf service in the dashboard and point its DNS at your server, then use that address in your apps.",
    },
    {
      q: "How do I back up Audiobookshelf?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the Audiobookshelf volumes to it: see [Back up volumes](/docs/services/backups). `audiobookshelf-data` holds your users, listening progress, bookmarks and library details; the other two hold your files. Audiobookshelf can also make its own backups of its database under **Settings** → **Backups**, which land on `audiobookshelf-data`.",
    },
  ],
  pairsWith: ["navidrome", "jellyfin", "calibre-web-automated", "kavita"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
};
