import { config, group, postgres, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "memos" });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "memos" });

/**
 * Memos applies the files in /etc/memos/config at every start. This one makes the template's SeaweedFS the default
 * attachment storage, so the memos service keeps nothing on disk. Each `${env:…}` is resolved by Memos from the
 * service's environment, so the keys stay in Sealed variables.
 */
const storage = JSON.stringify(
  {
    instanceSettings: [
      {
        name: "instance/settings/STORAGE",
        storageSetting: {
          storages: [
            {
              id: "s3",
              name: "SeaweedFS",
              type: "S3",
              s3Config: {
                endpoint: "${env:S3_ENDPOINT}",
                region: "${env:S3_REGION}",
                bucket: "${env:S3_BUCKET}",
                accessKeyId: "${env:S3_ACCESS_KEY_ID}",
                accessKeySecret: "${env:S3_SECRET_ACCESS_KEY}",
                usePathStyle: true,
              },
            },
          ],
          defaultStorageId: "s3",
        },
      },
    ],
  },
  null,
  2,
);

const app = service("memos", {
  image: "ghcr.io/usememos/memos:26.11",
  template: { id: "memos", version },
  healthcheck: { path: "/healthz", port: 5230, timeoutSeconds: 120 },
  public: { port: 5230 },
  env: {
    MEMOS_DRIVER: "postgres",
    MEMOS_DSN: db.env.DATABASE_URL,
    MEMOS_INSTANCE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_REGION: s3.env.S3_REGION,
    S3_BUCKET: "memos",
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "memos",
  version,
  requires: ["healthcheck_port"],
  appVersion: "26.11",
  name: "Memos",
  description: "A lightweight, open-source note-taking app for quick memos, with Markdown, tags and attachments, on PostgreSQL and S3 storage.",
  category: "productivity",
  icon: "memos",
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: [config("config", [{ name: "storage.json", content: storage }], [{ service: "memos", path: "/etc/memos/config" }])],
  groups: [group("Memos", ["memos", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["memos", "notes", "note taking", "microblog", "markdown", "journal"],
  website: "https://usememos.com",
  repository: "https://github.com/usememos/memos",
  docs: "https://usememos.com/docs",
  author: "getployz",
  primaryKeyword: "memos self hosted",
  secondaryKeywords: [
    "memos docker",
    "self host memos",
    "memos docker compose",
    "memos postgres",
    "self hosted note taking app",
    "google keep alternative",
  ],
  title: "Self-host Memos with Docker, a lightweight note-taking app",
  summary: "Run Memos with PostgreSQL and S3 storage on a server you rent: jot down quick notes in Markdown, tag them, attach files and reach them from any device.",
  about:
    "Memos is a place for the notes you'd otherwise lose: a thought, a link, a code snippet, a photo of a whiteboard. You type into one box at the top, in Markdown, and each memo lands in a timeline you can search, filter by tag and browse by day on a calendar. Memos can be private, shared with others signed in to your instance, or public with their own link.\n\nIt's quick because it's small: one Go service that opens in a second, with a REST API and access tokens for scripts, shortcuts and browser clippers. This template runs Memos on PostgreSQL, with attachments in an S3 bucket on SeaweedFS, so the app service keeps nothing on disk.",
  replaces: [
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Memos, PostgreSQL and SeaweedFS use about 400 MB of memory for a few people, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Memos address, shown on the memos service in the dashboard, once the deploy finishes.",
    "Memos opens on **Set up your instance**. Choose a username and password and choose **Create admin account**. Do this right after the deploy, since until then anyone with the address could take the admin account. Then skip or step through the welcome guide.",
    "Type your first memo in the box at the top, in Markdown, add a `#tag`, attach a file with **+** → **Add attachment** and choose **Save**.",
    "If only you, and the people you add under **Settings** → **Member**, should use it, open **Settings** → **System** and tick **Disallow user registration**.",
    "For scripts and apps, create a token under **Settings** → **Access Tokens** and send it as `Authorization: Bearer <token>` to the REST API at your address under `/api`, such as `/api/memos`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Memos free?",
      a: "Yes. Memos is open source under the MIT license, with no paid edition and no built-in limit on memos, attachments or users. You pay your hosting provider for the server.",
    },
    {
      q: "Who becomes the Memos admin?",
      a: "Whoever fills in **Set up your instance** first. A new Memos opens on that form, so open your address and create the admin account as soon as the deploy finishes. Memos keeps its own accounts, so there's no Ployz login in front of it, and the people you share with sign in to Memos without a Ployz account.",
    },
    {
      q: "Can strangers sign up to my Memos or read my memos?",
      a: "After the admin, anyone with the address can make a normal account until you tick **Disallow user registration** under **Settings** → **System**. Then only the admin adds people, under **Settings** → **Member**. Memos are private (**Only me**) by default. A memo you set to **Public** can be read by signed-out visitors while **Allow public access** is on, on the same settings page, and a **Protected** memo by anyone signed in.",
    },
    {
      q: "Where are my memos and attachments stored?",
      a: "Memos, tags and users are in the PostgreSQL service. Attachments go to the `memos` bucket on the s3 service (SeaweedFS), which Memos reads and serves itself, so the bucket stays private. The template sets that storage at every start, so **Settings** → **Storage** shows it as **Managed by configuration**.",
    },
    {
      q: "How do I use the Memos API?",
      a: "Create a token under **Settings** → **Access Tokens** and send it as `Authorization: Bearer <token>`. A `POST` to `https://<your address>/api/memos` with `{\"content\": \"Hello #api\"}` creates a memo, and a `GET` on the same path lists yours. Memos 26.10 moved the REST API from `/api/v1` to `/api`, so older scripts and apps may need an update: see upstream's [API changelog](https://github.com/usememos/memos/blob/main/proto/api/CHANGELOG.md).",
    },
    {
      q: "Are there Memos mobile and browser apps?",
      a: "Memos's web app works well on phones, and you can add it to your home screen from the browser's share menu. The Memos Web Clipper browser extension and community apps sign in with your address and an access token.",
    },
    {
      q: "I forgot my Memos password. How do I get back in?",
      a: "Memos has no password-reset email, so there's no reset link. Another admin can set you a new password: under **Settings** → **Member**, edit your account and type a new one. Keep your password in a password manager, and make a second admin early if more than one person relies on the instance.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the memos service in the dashboard and point its DNS at your server. `MEMOS_INSTANCE_URL` follows the first domain on the service, so share links use it after you deploy.",
    },
    {
      q: "How do I back up Memos?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `memos-postgres-data` and `memos-s3-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together, since memos in the database point at files in the bucket. **Settings** → **Export & Import** in Memos also exports your memos.",
    },
  ],
  pairsWith: ["outline", "bookstack", "n8n"],
  license: "MIT",
  verified: "2026-12-17",
};
