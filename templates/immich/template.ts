import { group, postgres, service, template, valkey, variants, volume, type TemplateSpec } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 3;
const image = "v3";

/**
 * Immich with its machine-learning service, or without it. Lite only leaves the machine-learning service and its model
 * cache out and turns machine learning off by default, so every member both have keeps its key and kind (rule 16).
 */
function immich(opts: { ml: boolean }): TemplateSpec {
  // Immich refuses to start without VectorChord, which the plain PostgreSQL image lacks.
  const db = postgres("postgres", { database: "immich", vectorchord: true });
  const queue = valkey("valkey");

  const app = service("immich", {
    image: `ghcr.io/immich-app/immich-server:${image}`,
    template: { id: "immich", version },
    healthcheck: { path: "/api/server/ping", timeoutSeconds: 120 },
    public: { port: 2283 },
    env: {
      IMMICH_PORT: "2283",
      DB_URL: db.env.DATABASE_URL,
      REDIS_HOSTNAME: queue.env.REDISHOST,
      REDIS_PORT: queue.env.REDISPORT,
      REDIS_USERNAME: queue.env.REDISUSER,
      REDIS_PASSWORD: queue.env.REDISPASSWORD,
      IMMICH_MACHINE_LEARNING_ENABLED: opts.ml ? "true" : "false",
      ...(opts.ml ? { IMMICH_MACHINE_LEARNING_URL: "http://${{ machine-learning.PLOYZ_PRIVATE_DOMAIN }}:3003" } : {}),
    },
  });

  const ml = service("machine-learning", {
    image: `ghcr.io/immich-app/immich-machine-learning:${image}`,
    healthcheck: { path: "/ping", port: 3003, timeoutSeconds: 120 },
    env: {
      IMMICH_PORT: "3003",
      MACHINE_LEARNING_MODEL_REVISION: "v2",
    },
  });

  return template({
    id: "immich",
    version,
    requires: opts.ml ? ["healthcheck_port"] : [],
    appVersion: "3",
    name: "Immich",
    description: "Self-hosted photo and video backup, a Google Photos alternative with smart search, faces and mobile apps.",
    category: "media",
    icon: "immich",
    services: opts.ml ? [app, ml, db.service, queue.service] : [app, db.service, queue.service],
    volumes: [
      volume("upload", [{ service: "immich", path: "/data" }], { sizeGb: 50 }),
      ...(opts.ml ? [volume("model-cache", [{ service: "machine-learning", path: "/cache" }], { sizeGb: 10 })] : []),
      ...db.volumes,
      ...queue.volumes,
    ],
    groups: [group("Immich", opts.ml ? ["immich", "machine-learning", "postgres", "valkey"] : ["immich", "postgres", "valkey"])],
  });
}

export default variants({
  default: "ml",
  variants: {
    ml: {
      name: "With smart search (ML)",
      description: "Adds Immich's machine-learning service for smart search, face recognition and text in photos. Immich asks for 6 GB of memory, 8 GB recommended.",
      spec: immich({ ml: true }),
    },
    lite: {
      name: "Lite, no ML",
      description: "Backup, albums, sharing, maps and the timeline without machine learning, for a server with 4 GB of memory. Search by file name, date, place and camera only.",
      spec: immich({ ml: false }),
    },
  },
});

export const meta: TemplateMeta = {
  tags: ["immich", "photos", "videos", "backup", "google photos alternative", "media", "postgres"],
  website: "https://immich.app",
  repository: "https://github.com/immich-app/immich",
  docs: "https://docs.immich.app",
  author: "getployz",
  primaryKeyword: "immich docker",
  secondaryKeywords: ["immich docker", "immich docker compose", "immich hosting", "self host immich", "deploy immich", "google photos alternative"],
  title: "Self-host Immich with Docker: a Google Photos alternative",
  summary: "Back up your phone's photos and videos to Immich, run from its official Docker images on a server you rent: a Google Photos alternative with search and faces.",
  about:
    "Immich backs up the photos and videos on your phone to your own server and shows them in a timeline, much like Google Photos. It has iOS and Android apps with background backup, albums, shared links, a map, memories, face recognition and smart search, which finds a photo from words like \"dog on a beach\".\n\nThis template runs the same four services as Immich's official Docker Compose file: the Immich server, its machine-learning service, Valkey for the job queue, and Immich's PostgreSQL build with the VectorChord extension. Your originals, thumbnails and transcoded videos stay on a volume on your server.",
  replaces: [
    {
      name: "Google One Basic",
      url: "https://one.google.com/about/plans",
      price: "$1.99 a month for 100 GB",
    },
    {
      name: "Google AI Plus (Google One 2 TB)",
      url: "https://one.google.com/about/plans",
      price: "$9.99 a month for 2 TB",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 6,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. Immich asks for 6 GB of memory with machine learning and 4 GB without (the Lite variant). Pick a server with more disk for a big library.",
  },
  firstSteps: [
    "Open your Immich address, shown on the immich service in the dashboard, choose **Getting Started** and create the admin account. Whoever finishes this form first becomes the admin, so do it right after the deploy.",
    "Sign in, go through Immich's short setup (theme, privacy and storage template), then drag photos or videos onto the page or choose **Upload**. Thumbnails appear in the timeline as each upload finishes.",
    "Install the Immich app on your phone, enter your Immich address as the server URL, sign in, and turn on backup for your camera roll.",
    "Add family or friends under **Administration** → **Users**. Immich has no public sign-up, so only the people you add can sign in.",
  ],
  faqs: [
    {
      q: "Is self-hosted Immich free?",
      a: "Yes. Immich is open source under the AGPL-3.0 license and has no paid features. The Immich team sells an optional [supporter license](https://buy.immich.app) that unlocks nothing. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "How much memory does Immich need?",
      a: "Immich asks for at least 6 GB of memory and 2 CPU cores, and recommends 8 GB and 4 cores. The Lite variant, without machine learning, needs about 4 GB. Thumbnails and video transcoding keep the CPU busy while a big library imports, then settle down.",
    },
    {
      q: "Can I open Immich away from home?",
      a: "Yes. Your Immich gets its own HTTPS address on the internet, so the mobile app backs up and the web app opens from anywhere, with no VPN or port forwarding. People sign in with their Immich accounts.",
    },
    {
      q: "How is this different from Immich's Docker Compose?",
      a: "It runs the same four services from the same publishers: `immich-server`, `immich-machine-learning`, Valkey and Immich's PostgreSQL with VectorChord, on PostgreSQL 18 and Valkey 9.2 lines that get patch updates. The Lite variant leaves machine learning out. Ployz adds the https address, a generated database password, health checks and deploys from the dashboard, so there's no `.env` file to edit or reverse proxy to set up.",
    },
    {
      q: "How do I connect the Immich mobile app?",
      a: "Install Immich from the App Store or Google Play. On the first screen, enter your Immich address (the https address on the immich service in the dashboard, or your own domain), then sign in with your Immich email and password. Turn on backup to upload your camera roll, including in the background. The address is public over https, so backup works from anywhere, not only at home.",
    },
    {
      q: "Who can sign in?",
      a: "Only people with an Immich account. Whoever completes the admin sign-up first becomes the admin; after that Immich refuses another admin sign-up, and it has no public registration. The admin adds each user under **Administration** → **Users**. There's no Ployz login in front of Immich, because the mobile apps sign in with Immich accounts and shared links must open for people without one.",
    },
    {
      q: "Where are my photos stored? Can I use S3?",
      a: "On the `upload` volume on your server, mounted at `/data`: originals, thumbnails, transcoded videos, profile pictures and Immich's own database backups. Immich doesn't support S3 or other object storage for the library, so the immich service keeps this volume and runs on one server. The volume starts at 50 GB. Grow it any time under the volume's **Settings** → **Storage limit** → **Grow** in the dashboard, while Immich keeps running.",
    },
    {
      q: "What does the machine-learning service do, and can I run without it?",
      a: "It powers smart search (find photos by describing them), face recognition, duplicate detection and text search in photos (OCR). It downloads its models into the `model-cache` volume the first time each one runs and is why Immich asks for 6 GB of memory instead of 4. Pick the **Lite, no ML** variant when you install to leave it out; machine learning starts switched off there, and you can still search by file name, date, place and camera.",
    },
    {
      q: "Can I import my Google Photos library?",
      a: "Yes. Export it with Google Takeout, then use [immich-go](https://github.com/simulot/immich-go), a community tool that reads the Takeout archives with their dates and albums and uploads them to your Immich address with an API key from your Immich account settings. For a few folders, uploading from the web page works too.",
    },
    {
      q: "How do I back up Immich?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the postgres service's volume and the `upload` volume to it, hourly when they change: see [Back up volumes](/docs/services/backups). Immich also writes a nightly database dump to `/data/backups` on the `upload` volume (under **Administration** → **Settings** → **Database Dump Settings**), so a backup of the `upload` volume holds the database too.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the immich service in the dashboard and point its DNS at your server. Enter that address in the mobile app, and set it as **External domain** under **Administration** → **Settings** → **Server Settings** so shared links use it.",
    },
  ],
  pairsWith: ["nextcloud", "paperless-ngx", "vaultwarden"],
  license: "AGPL-3.0-only",
  verified: "2026-12-10",
};
