import { group, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("siyuan", {
  image: "b3log/siyuan:v3.9.0",
  template: { id: "siyuan", version },
  healthcheck: { path: "/api/system/version", port: 6806, timeoutSeconds: 120 },
  public: { port: 6806 },
  env: {
    SIYUAN_ACCESS_AUTH_CODE: inputRef("ACCESS_AUTH_CODE"),
    TZ: "UTC",
  },
});

export default template({
  id: "siyuan",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.9",
  name: "SiYuan",
  description: "A privacy-first personal knowledge base with block references, two-way links, databases and flashcards, in Markdown you edit as you see it.",
  category: "productivity",
  icon: "siyuan",
  inputs: [
    input.secret("ACCESS_AUTH_CODE", {
      label: "Access authorization code",
      hint: "At least 12 characters, without spaces. You type it on SiYuan's lock screen to open your notes, so save it in your password manager.",
      minLength: 12,
      pattern: "\\S+",
    }),
  ],
  services: [app],
  volumes: [volume("siyuan-data", [{ service: "siyuan", path: "/siyuan/workspace" }])],
  groups: [group("SiYuan", ["siyuan"])],
});

export const meta: TemplateMeta = {
  tags: ["siyuan", "notes", "note taking", "knowledge base", "pkm", "markdown", "backlinks", "obsidian alternative"],
  website: "https://b3log.org/siyuan/en/",
  repository: "https://github.com/siyuan-note/siyuan",
  docs: "https://github.com/siyuan-note/siyuan#docker-hosting",
  author: "getployz",
  primaryKeyword: "siyuan self hosted",
  secondaryKeywords: [
    "siyuan docker",
    "siyuan note server",
    "self host siyuan",
    "siyuan docker compose",
    "self hosted knowledge base",
    "notion alternative self hosted",
  ],
  title: "Self-host SiYuan with Docker, a block-based personal knowledge base",
  summary: "Run SiYuan on a server you rent: a block-based notebook with two-way links, databases and flashcards you open from any browser, behind a code only you know.",
  about:
    "SiYuan is a personal knowledge management app built around blocks. Every paragraph, heading, list item and image is a block you can link to, embed elsewhere or query with SQL, so notes connect at a finer grain than whole pages, and backlinks show where each block is used. You write in Markdown that renders as you type, and SiYuan adds database tables, flashcards with spaced repetition, PDF annotation, math, diagrams, templates, a plugin and theme marketplace, and an HTTP API.\n\nThis template runs SiYuan's official Docker server, so you use SiYuan from any desktop or phone browser at your address. The Docker server can't export to PDF, HTML or Word or import Markdown files, which need SiYuan's desktop app. A lock screen asks for the access authorization code you choose at install before anything opens. Your workspace, with every notebook, asset, setting and SiYuan's own data history, lives on one volume.",
  replaces: [
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month, billed yearly",
    },
    {
      name: "Obsidian Sync Standard",
      url: "https://obsidian.md/pricing",
      price: "$4 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. SiYuan used about 110 MB of memory at idle on our test Server, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your SiYuan address, shown on the siyuan service in the dashboard, once the deploy finishes.",
    "SiYuan opens on its lock screen, which calls the code your lock screen password. Type the access authorization code you chose at install and choose **Unlock access**; tick **Remember me for 30 days** on your own devices.",
    "**Welcome to SiYuan** opens over your first document, **A Fresh Start**, in **My Notebook**. Choose **Simple** or **Full** for the interface, or **Skip and start writing** to keep the default.",
    "Write in the document: SiYuan renders Markdown as you type, and `/` opens headings, lists, tables and more. For a second document, hover over **My Notebook** under **Documents** and choose **+**, then type `((` and a few words to link to any block you've written.",
  ],
  faqs: [
    {
      q: "Is self-hosted SiYuan free?",
      a: "Yes. SiYuan is open source under the AGPL-3.0, and everything the Docker server does is free: editing, links, databases, flashcards, search and the API. SiYuan's paid plans add sync and backup between its desktop and mobile apps, to your own S3 or WebDAV storage ($64 once) or to SiYuan Cloud. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my SiYuan?",
      a: "Only someone with the access authorization code you chose at install. SiYuan is a single-user app: there are no accounts, and the lock screen shows nothing until the code is typed. After a few wrong codes SiYuan asks for a captcha too, and after five it pauses sign-in for a while. Every visitor reaches SiYuan through your Server's proxy, so that pause applies to you as well as to whoever guessed. SiYuan keeps its own lock screen, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I change the access authorization code?",
      a: "On the siyuan service in the dashboard, open **Variables** and delete `SIYUAN_ACCESS_AUTH_CODE`. Add it again with **New Variable**, the new code as its value and **Sealed** ticked, then deploy and confirm the change. SiYuan reads the code from that variable at every start, so the old code stops working and browsers that were signed in are asked for the new one. Changing the lock screen password under **Settings** → **Authentication** in SiYuan lasts only until the next restart or deploy, when the variable's code comes back.",
    },
    {
      q: "I forgot my access authorization code. How do I get back in?",
      a: "Set a new one from the dashboard, as in the question above: replace the `SIYUAN_ACCESS_AUTH_CODE` variable on the siyuan service with a new Sealed value and deploy. Your notes stay as they are on the volume.",
    },
    {
      q: "Can I use the SiYuan desktop or mobile app with this server?",
      a: "Not as a client of this server. SiYuan's apps each keep their own workspace and sync through SiYuan Cloud, S3 or WebDAV on a paid plan, not through a Docker server. Use this server from any browser instead: SiYuan switches to its mobile layout on a phone, and you can add it to your home screen from the browser's share menu.",
    },
    {
      q: "Can scripts and the web clipper use my notes?",
      a: "Yes. Copy the API token from **Settings** → **Authentication** and send it as `Authorization: Token <token>` with a `POST` to your address under `/api`, such as `/api/notebook/lsNotebooks` or `/api/filetree/createDocWithMd`. See SiYuan's [API docs](https://github.com/siyuan-note/siyuan/blob/master/docs/API.md). The SiYuan web clipper for Chrome and Edge takes your address and the same token.",
    },
    {
      q: "Why are my daily notes dated in the wrong time zone?",
      a: "The template runs SiYuan on UTC, so a daily note can land on the next or previous day late in your evening. Set the `TZ` variable on the siyuan service in the dashboard to your time zone, such as `Europe/Berlin` or `America/New_York`, and deploy.",
    },
    {
      q: "Where does SiYuan keep my notes?",
      a: "In SiYuan's workspace folder on the `siyuan-data` volume: each document is a `.sy` file inside its notebook's folder, with images and attachments under `data/assets`, your settings in `conf` and SiYuan's own snapshots in `repo`. Because the data is on a volume, SiYuan runs as one replica on one Server.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the siyuan service in the dashboard and point its DNS at your server. SiYuan doesn't store its own address, so it works on the new domain at once; sign in there with the same code.",
    },
    {
      q: "How do I back up SiYuan?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `siyuan-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). SiYuan also keeps its own snapshots on the same volume, which you browse and roll back from the **Workspace** menu at the top left under **Data History**.",
    },
  ],
  pairsWith: ["trilium", "memos", "vaultwarden"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 106,
    services: {
      siyuan: 106,
    },
    diskMb: 111,
  },
};
