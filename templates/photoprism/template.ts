import { group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 2;

// PhotoPrism's own compose runs MariaDB with these server settings.
const db = mariadb("mariadb", {
  database: "photoprism",
  settings: {
    "innodb-buffer-pool-size": "512M",
    "transaction-isolation": "READ-COMMITTED",
    "character-set-server": "utf8mb4",
    "collation-server": "utf8mb4_unicode_ci",
    "max-connections": "512",
    "innodb-rollback-on-timeout": "OFF",
    "innodb-lock-wait-timeout": "120",
  },
});

/**
 * PhotoPrism sets the admin password from PHOTOPRISM_ADMIN_PASSWORD only while the account has none, so later changes
 * made in its settings survive a redeploy. Ployz's ingress serves HTTPS, so PhotoPrism's own TLS is off.
 */
const photoprism = service("photoprism", {
  image: "photoprism/photoprism:261029",
  template: { id: "photoprism", version },
  healthcheck: { path: "/api/v1/status", timeoutSeconds: 300 },
  public: { port: 2342 },
  env: {
    PHOTOPRISM_ADMIN_USER: "admin",
    PHOTOPRISM_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    PHOTOPRISM_AUTH_MODE: "password",
    PHOTOPRISM_SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    PHOTOPRISM_DISABLE_TLS: "true",
    PHOTOPRISM_DEFAULT_TLS: "false",
    PHOTOPRISM_TRUSTED_PROXY: "10.210.0.0/16,fdcd::/16",
    PHOTOPRISM_UPLOAD_ARCHIVES: "true",
    PHOTOPRISM_BACKUP_DATABASE: "true",
    PHOTOPRISM_BACKUP_ALBUMS: "true",
    PHOTOPRISM_DATABASE_DRIVER: "mysql",
    PHOTOPRISM_DATABASE_SERVER: `${db.env.MYSQLHOST}:${db.env.MYSQLPORT}`,
    PHOTOPRISM_DATABASE_NAME: db.env.MYSQLDATABASE,
    PHOTOPRISM_DATABASE_USER: db.env.MYSQLUSER,
    PHOTOPRISM_DATABASE_PASSWORD: db.env.MYSQLPASSWORD,
  },
});

export default template({
  id: "photoprism",
  version,
  appVersion: "261029",
  name: "PhotoPrism",
  description: "Your own photo library that sorts pictures by place, face and subject, a Google Photos alternative.",
  category: "media",
  icon: "photoprism",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to PhotoPrism as admin with this password. 8 to 72 characters. Only used on the first start; change it later in PhotoPrism.",
      minLength: 8,
      maxLength: 72,
    }),
  ],
  services: [photoprism, db.service],
  volumes: [
    volume("originals", [{ service: "photoprism", path: "/photoprism/originals" }], { sizeGb: 20 }),
    volume("storage", [{ service: "photoprism", path: "/photoprism/storage" }], { sizeGb: 10 }),
    ...db.volumes,
  ],
  groups: [group("PhotoPrism", ["photoprism", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["photoprism", "photos", "photo management", "google photos alternative", "gallery", "face recognition", "media"],
  website: "https://www.photoprism.app",
  repository: "https://github.com/photoprism/photoprism",
  docs: "https://docs.photoprism.app",
  author: "getployz",
  primaryKeyword: "photoprism docker",
  secondaryKeywords: [
    "photoprism docker compose",
    "self host photoprism",
    "photoprism server",
    "self hosted photo library",
    "google photos alternative",
    "photoprism mariadb",
  ],
  title: "Self-host PhotoPrism with Docker: a Google Photos alternative",
  summary: "Keep your photos and videos on a server you rent with PhotoPrism, which sorts them by place, face and subject. A self-hosted Google Photos alternative.",
  about:
    "PhotoPrism is a photo library for the pictures and videos you take. It reads the date, camera and location in each file, names places on a world map, recognizes faces and tags what's in each picture with a model that runs on your own server, so you can search for \"dog\" or \"beach\" without sending your photos to a cloud service. It also makes albums, moments and share links, plays videos, and reads RAW and Live Photos.\n\nThis template runs PhotoPrism from its official Docker image with a MariaDB database, as PhotoPrism recommends. Your originals and PhotoPrism's thumbnails, sidecar files and cache are on volumes on your server. You set the admin password when you deploy, and upload photos from PhotoPrism's own web page.",
  replaces: [
    {
      name: "Google One 2 TB",
      url: "https://one.google.com/about/plans",
      price: "$9.99 a month",
    },
    {
      name: "iCloud+ 2 TB",
      url: "https://www.apple.com/icloud/",
      price: "$9.99 a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. PhotoPrism uses about 400 MB at rest, but indexing a large upload needs several GB of memory and every core it gets; PhotoPrism asks for at least 4 GB. Size the disk from your photos plus about a fifth more for thumbnails.",
  },
  firstSteps: [
    "Open your PhotoPrism address, shown on the photoprism service in the dashboard, and sign in with the name `admin` and the admin password you chose when you deployed.",
    "Open the menu (⋮) at the top right and choose **Upload…**, or press Ctrl-U. Drag a few photos into the dialog or choose **Browse Files**, then choose **Upload**. PhotoPrism imports and indexes them; they show up in **Search** within a minute, with the place and camera they were taken with.",
    "Pictures with no camera details, such as screenshots or images from the web, wait under **Review** in the sidebar. Choose ✓ on a picture to move it into your library.",
    "Search for what's in a picture, such as `dog` or `beach`, or open **Places** to see your photos on a map. Change the admin password under **Settings** → **Account** → **Change Password**.",
  ],
  faqs: [
    {
      q: "Is self-hosted PhotoPrism free?",
      a: "Yes. PhotoPrism's Community Edition is free software under the AGPL-3.0 license, and it's what this template runs. PhotoPrism also sells optional memberships that unlock extra features, and a Pro edition for teams. You pay your hosting provider for the server and its disk.",
    },
    {
      q: "Does PhotoPrism replace Google Photos?",
      a: "For browsing, searching and keeping your photos, yes. It reads dates, places and cameras from your files, finds faces, tags what's in each picture and plays videos, all on your server. There's no official phone app: PhotoPrism's web page works on phones and installs as an app from the browser, and apps such as PhotoSync upload your camera roll to it over WebDAV. If you want automatic phone backup and a native app first, look at Immich.",
    },
    {
      q: "How do I get my photos onto the server?",
      a: "Upload them from PhotoPrism's web page: open the menu (⋮) at the top right, choose **Upload…**, pick files or drop them in, and choose **Upload**. ZIP archives are unpacked. To upload a whole camera roll from your phone, point an app that speaks WebDAV, such as PhotoSync, at your PhotoPrism address with `/originals/` at the end, and sign in as `admin`. PhotoPrism indexes WebDAV uploads a few minutes after they land.",
    },
    {
      q: "Why don't some of my pictures show up?",
      a: "PhotoPrism holds back pictures that look non-photographic or low quality, such as screenshots, downloads and pictures with no camera details, until you approve them. Find them under **Review** in the sidebar and choose ✓ to add each one to your library, or ✕ to archive it.",
    },
    {
      q: "Who can sign in?",
      a: "The admin account, with the name `admin` and the password you chose when you deployed. The free Community Edition has no page for adding more users, so it's a library for one person. To show photos to family or friends, open an album, choose **Share** in its menu (⋮) and send the link; it needs no account. There's no Ployz login in front of PhotoPrism, because share links and WebDAV apps have to reach it directly.",
    },
    {
      q: "What if I change or forget the admin password?",
      a: "PhotoPrism sets the admin password from the install only while the account has none, so a password you change under **Settings** → **Account** stays after every deploy. PhotoPrism's Community Edition sends no email and has no password reset, so keep the password in a password manager.",
    },
    {
      q: "Does face recognition and search work without a GPU?",
      a: "Yes. PhotoPrism's face detection and picture tags run on the CPU with small models built into the image, with no GPU or cloud service. Indexing a big upload takes a while on a small server; the pictures show up as they're done. Ployz doesn't pass a server's GPU into containers, so video is converted on the CPU too.",
    },
    {
      q: "How much disk does it use?",
      a: "The `photoprism-originals` volume, which holds your photos and videos, starts at 20 GB. `photoprism-storage` starts at 10 GB for thumbnails, sidecar files, the cache and PhotoPrism's own database backups, and `photoprism-mariadb-data` at 5 GB for the database. Thumbnails take roughly a fifth of the size of your originals. Grow a volume any time under its **Settings** → **Storage limit** → **Grow** in the dashboard.",
    },
    {
      q: "How is this different from PhotoPrism's Docker Compose?",
      a: "It runs the same official `photoprism/photoprism` image with MariaDB and the database settings from PhotoPrism's own compose file, with the database password generated for each install instead of `insecure`. Ployz adds the https address, health checks and deploys from the dashboard, so there's no reverse proxy, certificate or bind mount to set up, and PhotoPrism's own self-signed HTTPS is off.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the photoprism service in the dashboard and point its DNS at your server. PhotoPrism builds its share links from the service's address, so deploy once more after adding the domain.",
    },
    {
      q: "How do I back up PhotoPrism?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the PhotoPrism volumes to it: see [Back up volumes](/docs/services/backups). `photoprism-originals` holds your photos and `photoprism-mariadb-data` your albums, faces, labels and edits. PhotoPrism also writes a daily dump of its database, album files and a YAML sidecar file for each photo onto `photoprism-storage`, from which it can rebuild its index.",
    },
  ],
  pairsWith: ["nextcloud", "jellyfin", "filebrowser"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
};
