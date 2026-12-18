import { group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 3;

const db = postgres("postgres", { database: "peertube" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "peertube", public: true, privateSignatures: true });

/** Every object storage section that hands browsers a file URL, which must name the public S3 address, not the private one. */
const publicSections = [
  "STREAMING_PLAYLISTS",
  "WEB_VIDEOS",
  "USER_EXPORTS",
  "ORIGINAL_VIDEO_FILES",
  "CAPTIONS",
  "AVATARS",
  "THUMBNAILS",
  "STORYBOARDS",
  "TORRENTS",
  "UPLOADS",
  "CACHE",
  "REDUNDANCY",
];
const s3PublicUrl = `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/peertube`;

const peertube = service("peertube", {
  image: "chocobozzz/peertube:v9.0.1",
  template: { id: "peertube", version },
  healthcheck: { path: "/api/v1/ping", port: 9000, timeoutSeconds: 300 },
  public: { port: 9000 },
  env: {
    PEERTUBE_WEBSERVER_HOSTNAME: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    PEERTUBE_SECRET: hex(32),
    PEERTUBE_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    PT_INITIAL_ROOT_PASSWORD: inputRef("ROOT_PASSWORD"),
    PEERTUBE_DB_HOSTNAME: db.env.PGHOST,
    PEERTUBE_DB_PORT: db.env.PGPORT,
    PEERTUBE_DB_NAME: db.env.PGDATABASE,
    PEERTUBE_DB_USERNAME: db.env.PGUSER,
    PEERTUBE_DB_PASSWORD: db.env.PGPASSWORD,
    PEERTUBE_DB_SSL: "false",
    PEERTUBE_REDIS_HOSTNAME: cache.env.REDISHOST,
    PEERTUBE_REDIS_PORT: cache.env.REDISPORT,
    PEERTUBE_REDIS_AUTH: cache.env.REDISPASSWORD,
    PEERTUBE_SMTP_HOSTNAME: inputRef("SMTP_HOST"),
    PEERTUBE_SMTP_PORT: inputRef("SMTP_PORT"),
    PEERTUBE_SMTP_USERNAME: inputRef("SMTP_USERNAME"),
    PEERTUBE_SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
    PEERTUBE_SMTP_FROM: inputRef("SMTP_FROM"),
    PEERTUBE_SMTP_TLS: "false",
    PEERTUBE_SMTP_DISABLE_STARTTLS: "false",
    PEERTUBE_LIVE_ENABLED: "false",
    PEERTUBE_OBJECT_STORAGE_ENABLED: "true",
    PEERTUBE_OBJECT_STORAGE_ENDPOINT: s3.env.S3_ENDPOINT,
    PEERTUBE_OBJECT_STORAGE_REGION: s3.env.S3_REGION,
    PEERTUBE_OBJECT_STORAGE_FORCE_PATH_STYLE: "true",
    PEERTUBE_OBJECT_STORAGE_CREDENTIALS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    PEERTUBE_OBJECT_STORAGE_CREDENTIALS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    PEERTUBE_OBJECT_STORAGE_UPLOAD_ACL_PUBLIC: "public-read",
    PEERTUBE_OBJECT_STORAGE_UPLOAD_ACL_PRIVATE: "private",
    ...Object.fromEntries(publicSections.map((section) => [`PEERTUBE_OBJECT_STORAGE_${section}_BASE_URL`, s3PublicUrl])),
  },
});

export default template({
  id: "peertube",
  version,
  requires: ["healthcheck_port"],
  appVersion: "9",
  name: "PeerTube",
  description: "Your own video platform, a YouTube alternative that federates with other PeerTube sites, with videos in S3 storage.",
  category: "media",
  icon: "peertube",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email of PeerTube's root admin, also shown as the site's contact. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ROOT_PASSWORD", {
      label: "Root password",
      hint: "You sign in to PeerTube as root with it; change it later in PeerTube.",
      minLength: 8,
      maxLength: 50,
    }),
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Optional. PeerTube sends sign-up checks, password resets and notifications through it, such as smtp.resend.com. Leave empty to send no mail.",
    }),
    input.number("SMTP_PORT", {
      label: "SMTP port",
      hint: "587 with STARTTLS, which most providers offer.",
      required: true,
      default: 587,
      min: 1,
      max: 65535,
    }),
    input.string("SMTP_USERNAME", {
      label: "SMTP username",
      hint: "Leave empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Leave empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The From address on PeerTube's emails, which your SMTP provider must accept.",
      required: true,
      default: "peertube@example.com",
      format: "email",
    }),
  ],
  services: [peertube, db.service, cache.service, s3.service],
  volumes: [
    volume("data", [{ service: "peertube", path: "/data" }], { sizeGb: 5 }),
    volume("config", [{ service: "peertube", path: "/config" }], { sizeGb: 1 }),
    ...db.volumes,
    ...cache.volumes,
    ...s3.volumes,
  ],
  configs: s3.configs,
  groups: [group("PeerTube", ["peertube", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["peertube", "video", "video hosting", "youtube alternative", "vimeo alternative", "fediverse", "activitypub", "media"],
  website: "https://joinpeertube.org",
  repository: "https://github.com/Chocobozzz/PeerTube",
  docs: "https://docs.joinpeertube.org",
  author: "getployz",
  primaryKeyword: "peertube docker",
  secondaryKeywords: ["peertube docker compose", "self host peertube", "peertube server", "peertube hosting", "deploy peertube", "youtube alternative"],
  title: "Self-host PeerTube with Docker: your own YouTube alternative",
  summary: "Host your own videos with PeerTube on a server you rent: uploads, channels, playlists and federation with other PeerTube sites, with videos stored in S3.",
  about:
    "PeerTube is a free video platform you run yourself, much like your own YouTube or Vimeo. People upload videos, PeerTube converts them into streams that play in any browser, and viewers browse channels, playlists, comments and subscriptions. There are no ads, no algorithm you don't control and no company that can take your videos down.\n\nPeerTube speaks ActivityPub, so your site can follow other PeerTube sites and show their videos, and people on Mastodon and other fediverse apps can follow your channels and comment. This template runs PeerTube's official Docker image with PostgreSQL, Redis and an S3 store for the videos, the way large PeerTube sites run it.",
  replaces: [
    {
      name: "Vimeo Starter",
      url: "https://vimeo.com/upgrade",
      price: "$12 a seat a month, billed yearly",
    },
    {
      name: "Vimeo Standard",
      url: "https://vimeo.com/upgrade",
      price: "$25 a seat a month, billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. PeerTube needs about 2 GB of memory; the CPU decides how fast uploads are converted. Videos take disk, so grow the S3 volume, or pick a server with more disk, as your library grows.",
  },
  firstSteps: [
    "Open your PeerTube address, shown on the peertube service in the dashboard, choose **Login** and sign in as `root` with the root password you set at install.",
    "PeerTube welcomes its administrator: choose **Let's go!** for its setup wizard. Name your platform, pick what it's for (**Institutional** suits one person or one organization publishing videos), check the preview and choose **Confirm this configuration**; if it installs a plugin, it asks for your root password once more. Change any of it later under **Administration** → **Settings**.",
    "Choose **Publish**, drop in a video file, check its title and choose **Save**. PeerTube converts it into streams on the server and publishes it when the first one is ready, usually within a minute for a short clip. Open it and press play.",
    "Under **Administration** → **Overview** → **Users**, create accounts for the people who will publish, or turn on **Enable Signup** under **Administration** → **Settings** → **General**.",
  ],
  faqs: [
    {
      q: "Is self-hosted PeerTube free?",
      a: "Yes. PeerTube is free software under the AGPL-3.0 license, made by the French non-profit Framasoft, with no paid features. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "What's the root password, and why do I set it at install?",
      a: "PeerTube's first admin is the user `root`. Left alone, PeerTube makes up a password on its first start and prints it in its logs. This template sets it from the root password you type at install instead, which your browser seals before it leaves it. PeerTube still writes it to its log on its first start, but the dashboard's logs show `[secret PT_INITIAL_ROOT_PASSWORD]` in its place, and the log file PeerTube keeps on the `peertube-data` volume stays on your server. Change it any time under **My account** → **Settings** → **Password**. The template only uses it on the first start, so changing it in PeerTube is what counts afterwards.",
    },
    {
      q: "Where are my videos stored?",
      a: "In the S3 store that runs next to PeerTube, on the `peertube-s3-data` volume, which starts at 10 GB. Browsers stream public and unlisted videos straight from the S3 store's own https address, so PeerTube's server isn't in the way of every view. PeerTube streams private, internal and password-protected videos itself, and the store refuses direct requests for them. Grow the volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard. The `peertube-data` volume holds plugins, logs and temporary files while a video converts, and `peertube-config` the settings you change in **Administration**.",
    },
    {
      q: "How long does a video take to process?",
      a: "PeerTube converts each upload into HLS streams at the resolutions you turn on, from 144p up to the original's, on the server's CPU. On 2 to 4 cores a few minutes of 1080p video takes a few minutes; the video shows as **processing** until its first stream is ready. Pick which resolutions to make under **Administration** → **Settings** → **VOD**; fewer resolutions convert faster on a small server. Ployz doesn't pass a GPU into containers, so there's no hardware encoding.",
    },
    {
      q: "Does federation work?",
      a: "Yes. Federation runs over your PeerTube's https address, so following other PeerTube sites, being followed, and Mastodon users following and commenting on your channels all work with no extra ports. Pick which sites to follow under **Administration** → **Settings** → **Federation**. Pick the address you want to keep before the first deploy: PeerTube records its address on its first start, and its identity on other sites is built on it, so changing it later breaks federation.",
    },
    {
      q: "Can I stream live?",
      a: "Not with this template. PeerTube takes live streams from OBS and other encoders over RTMP on port 1935, and Ployz only routes HTTPS to a service, so the template keeps live switched off with `PEERTUBE_LIVE_ENABLED=false`, even if the setup wizard or **Administration** turns it on. Upload recordings as regular videos instead. The Livechat plugin the setup wizard may install does no harm, but has no live videos to chat on.",
    },
    {
      q: "Does PeerTube need an SMTP server?",
      a: "No, it's optional. Without one, PeerTube sends no mail: sign-in still works, but there's no password reset by email, no email check on sign-up and no notification emails. Your admin resets a user's password under **Administration** → **Overview** → **Users**. To turn mail on, fill in the SMTP fields when you install, or set `PEERTUBE_SMTP_HOSTNAME` and the other `PEERTUBE_SMTP_` variables on the peertube service later and deploy.",
    },
    {
      q: "Who can sign in and upload?",
      a: "Only the accounts you allow. Registration stays off unless you pick **Community-based** in the setup wizard (sign-ups then need a moderator's approval) or turn it on later, and root creates users under **Administration** → **Overview** → **Users**, each with an upload quota. Anyone can watch public videos on your address without an account. There's no Ployz login in front of PeerTube, because viewers, other PeerTube sites and fediverse apps must reach it.",
    },
    {
      q: "How is this different from PeerTube's Docker Compose?",
      a: "It runs the same official `chocobozzz/peertube` image with PostgreSQL and Redis, but stores videos in S3 object storage, which the upstream Compose file leaves to you. Ployz gives it an https address with no nginx, certbot or Postfix containers, generates the database, Redis and PeerTube secrets, and deploys from the dashboard.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes, but choose it when you install, before the first deploy: pick your own domain for the peertube service under **Public domain** and point its DNS at your server. PeerTube records its address on its first start; moving an existing PeerTube to a new domain needs PeerTube's `update-host` script, and other sites keep the old links, so federation breaks.",
    },
    {
      q: "How do I back up PeerTube?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the postgres, `peertube-s3-data`, `peertube-data` and `peertube-config` volumes to it: see [Back up volumes](/docs/services/backups). The database holds users, channels, comments and video details, and the S3 volume the videos themselves, so restore them together.",
    },
  ],
  pairsWith: ["mastodon", "nextcloud", "immich"],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
};
