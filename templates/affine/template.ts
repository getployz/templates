import { readFileSync } from "node:fs";
import { config, group, hex, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const setup = readFileSync(new URL("./files/ployz-setup.mjs", import.meta.url), "utf8");

// AFFiNE's AI search stores embeddings with pgvector, which this PostgreSQL build carries.
const db = postgres("postgres", { database: "affine", vectorchord: true });
const cache = redis("redis");
// AFFiNE sends browsers presigned links straight to the S3 store for images and files, so the store needs a public address.
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "affine-blobs,affine-avatars,affine-copilot", public: true });

const app = service("affine", {
  image: "ghcr.io/toeverything/affine:0.27.4",
  template: { id: "affine", version: 2 },
  startCommand: ["sh", "-c", "node /etc/affine/ployz-setup.mjs && exec node ./dist/main.js"],
  preDeployCommand: ["sh", "-c", "node /etc/affine/ployz-setup.mjs && node ./scripts/self-host-predeploy.js"],
  preDeployTimeout: 600,
  healthcheck: { path: "/info", port: 3010, timeoutSeconds: 300 },
  public: { port: 3010 },
  env: {
    AFFINE_SERVER_PORT: "3010",
    AFFINE_SERVER_EXTERNAL_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    AFFINE_SERVER_HTTPS: "true",
    AFFINE_KEY_SEED: hex(32),
    AFFINE_INDEXER_ENABLED: "false",
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_SERVER_HOST: cache.env.REDISHOST,
    REDIS_SERVER_PORT: cache.env.REDISPORT,
    REDIS_SERVER_PASSWORD: cache.env.REDISPASSWORD,
    S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "affine",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "0.27",
  name: "AFFiNE",
  description: "Open-source docs, whiteboards and databases in one workspace, a Notion and Miro alternative, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "affine",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("affine-setup", [{ name: "ployz-setup.mjs", content: setup }], [{ service: "affine", path: "/etc/affine" }])],
  groups: [group("AFFiNE", ["affine", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["affine", "notion alternative", "miro alternative", "notes", "docs", "whiteboard", "knowledge base", "wiki", "postgres"],
  website: "https://affine.pro",
  repository: "https://github.com/toeverything/AFFiNE",
  docs: "https://docs.affine.pro/self-host-affine",
  author: "getployz",
  primaryKeyword: "affine self hosted",
  secondaryKeywords: ["self host affine", "affine docker", "affine docker compose", "notion alternative self hosted", "open source notion alternative", "deploy affine"],
  title: "Self-host AFFiNE, the open-source Notion and Miro alternative",
  summary: "Run AFFiNE on PostgreSQL, Redis and S3 storage on a server you rent: docs, whiteboards and databases your team edits together, free up to 10 seats a workspace.",
  about:
    "AFFiNE is an open-source workspace for writing and planning, in the spirit of Notion and Miro in one app. Every page is both a doc and an edgeless whiteboard, so you can write, then switch to a canvas to sketch, arrange sticky notes and draw diagrams around the same content. It has databases with table and kanban views, a daily journal, tags, collections and real-time editing with your team, plus desktop and mobile apps that sync with your server.\n\nThis template runs AFFiNE's server, which also serves the web app, on PostgreSQL with pgvector, with Redis for its job queue and caches and an S3 store for images and files. The AFFiNE service keeps nothing on disk.",
  replaces: [
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month",
    },
    {
      name: "AFFiNE Cloud Team",
      url: "https://affine.pro/pricing",
      price: "$10 per seat a month billed yearly",
    },
    {
      name: "Miro Starter",
      url: "https://miro.com/pricing/",
      price: "$8 per member a month billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pick more disk for a workspace with many images and files.",
  },
  firstSteps: [
    "Open your AFFiNE address, shown on the affine service in the Ployz dashboard, once the deploy finishes. AFFiNE opens on its setup page: choose **Continue**, then enter your name, email and a password to create the administrator account. Do this right after the deploy, because the first account becomes the admin.",
    "AFFiNE drops you in its admin panel. Under **Settings** → **Auth**, turn off **Whether allow new registrations** unless you want anyone with the address to sign up, set **Minimum account age in seconds before new accounts can invite members or create share links** to `0` so you can invite your team today, and choose **Save**.",
    "Open your AFFiNE address again. The **Demo Workspace** it shows lives only in this browser, so open the workspace menu at the top left, choose **Create workspace**, give it a name and leave **Workspace type** on **AFFiNE Self-hosted**. Only self-hosted workspaces are saved on your server and shared with your team.",
    "Choose **+** next to **Search** for a new doc, type a title and start writing. Type `/` for blocks such as headings, tables and databases, paste an image, or switch the doc to **Edgeless** at the top to draw on a whiteboard.",
  ],
  faqs: [
    {
      q: "Is self-hosted AFFiNE free?",
      a: "Yes, for up to 10 seats per workspace. AFFiNE's editor is open source under the MIT license and its Community Edition server under MPL 2.0; Enterprise server features are under AFFiNE's own source-available license. A workspace with more than 10 members needs AFFiNE's self-hosted [Team plan](https://affine.pro/pricing#selfhost-plans), $10 per seat a month billed yearly or $12 billed monthly, which you buy under the workspace's **License** settings; a server that can't reach AFFiNE's license service needs an Installable License from AFFiNE's sales team instead. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my AFFiNE?",
      a: "Anyone with the address reaches AFFiNE's own sign-in page, and AFFiNE keeps its own accounts, so there's no Ployz login in front of it. The desktop and mobile apps sign in to your server with the same accounts. New sign-ups are allowed until you turn off **Whether allow new registrations** under **Settings** → **Auth** in the admin panel at `/admin`. AFFiNE saves that setting in its database, so it stays across deploys. With sign-ups off, add people from **Accounts** in the admin panel.",
    },
    {
      q: "Why is my first workspace called Demo Workspace, and where did it go?",
      a: "AFFiNE always starts a local **Demo Workspace** that is stored only in your browser. Your server doesn't see it, and clearing the browser deletes it. Create a workspace with **Workspace type** set to **AFFiNE Self-hosted** for anything you want to keep or share; that one lives in your server's database and S3 store and opens from any browser or app you sign in to.",
    },
    {
      q: "Where does AFFiNE keep my data?",
      a: "Docs, workspaces, accounts and settings live in the PostgreSQL service. Images, attachments and avatars go to the S3 store in the template, in its `affine-blobs` and `affine-avatars` buckets. Redis holds AFFiNE's job queue. The affine service keeps nothing on disk. The template generates `AFFINE_KEY_SEED`, from which AFFiNE's private key is made at each start. AFFiNE encrypts saved credentials, such as AI provider keys, with it, so keep it.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "When a browser shows an image or opens a file, AFFiNE sends it a short-lived signed link straight to the file in S3, so the link has to work from outside your Servers. Every request still needs the store's generated keys or a signed link, so nobody can list or read your files without one.",
    },
    {
      q: "Can I use the AFFiNE desktop app with my server?",
      a: "Yes. In AFFiNE's desktop app, open the workspace list at the top left, choose **Add Server**, enter your AFFiNE address and sign in with your account. Your self-hosted workspaces then show in the app and sync with the web.",
    },
    {
      q: "Does AFFiNE send email?",
      a: "Not until you add an SMTP server under **Settings** → **Notification** in the admin panel; AFFiNE saves it in its database. Without email, invite people with **Invite members** → **Invite Link** → **Generate** in the workspace, and reset a forgotten password from **Accounts** in the admin panel.",
    },
    {
      q: "Why does Generate do nothing when I make an invite link?",
      a: "AFFiNE won't let an account younger than a day invite people or create share links, and it shows no error when it refuses. Set **Minimum account age in seconds before new accounts can invite members or create share links** to `0` under **Settings** → **Auth** in the admin panel at `/admin` and choose **Save**, then generate the link again.",
    },
    {
      q: "How many people can join a workspace?",
      a: "A self-hosted AFFiNE allows up to 10 members in each workspace, as AFFiNE's pricing page lists for self-hosting. You can make as many workspaces and accounts as you like.",
    },
    {
      q: "Does AI work?",
      a: "AFFiNE AI is off until you turn it on and give it a model provider. Turn on AI and bring-your-own-key under **AI BYOK** in the admin panel at `/admin`, then add your OpenAI or other provider's key in the workspace under **Settings** → **Integrations** → **AI BYOK**. The database already has the pgvector extension AFFiNE uses to search your docs with AI.",
    },
    {
      q: "How do I back up AFFiNE?",
      a: "Back up the postgres service and the `s3-data` volume. Ployz takes automatic snapshots of volumes, but they stay on the same server; keep a copy somewhere else. You can also export a workspace from its settings in AFFiNE.",
    },
  ],
  pairsWith: ["excalidraw", "nextcloud", "n8n"],
  license: "MIT AND MPL-2.0",
  licenseNote: "The editor is MIT and the Community Edition server MPL 2.0; enterprise server features are under AFFiNE's own source-available EE license.",
  verified: "2026-12-16",
};
