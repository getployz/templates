import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("trilium", {
  image: "triliumnext/trilium:v0.108.1",
  template: { id: "trilium", version },
  healthcheck: { path: "/api/health-check", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    TRILIUM_NETWORK_TRUSTEDREVERSEPROXY: "10.210.0.0/16,fdcd::/16",
  },
});

export default template({
  id: "trilium",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.108",
  name: "Trilium Notes",
  description: "A hierarchical note-taking app for building a personal knowledge base, with rich text, code, diagrams and sync to the desktop app.",
  category: "productivity",
  icon: "trilium",
  services: [app],
  volumes: [volume("trilium-data", [{ service: "trilium", path: "/home/node/trilium-data" }])],
  groups: [group("Trilium Notes", ["trilium"])],
});

export const meta: TemplateMeta = {
  tags: ["trilium", "triliumnext", "notes", "note taking", "knowledge base", "personal wiki", "markdown"],
  website: "https://triliumnotes.org",
  repository: "https://github.com/TriliumNext/Trilium",
  docs: "https://docs.triliumnotes.org",
  author: "getployz",
  primaryKeyword: "trilium notes self hosted",
  secondaryKeywords: [
    "trilium docker",
    "triliumnext docker",
    "self host trilium",
    "trilium sync server",
    "self hosted knowledge base",
    "notion alternative self hosted",
  ],
  title: "Self-host Trilium Notes with Docker, a personal knowledge base",
  summary: "Run Trilium Notes on a server you rent: a tree of rich notes, code and diagrams you open from any browser, and a sync server for Trilium's desktop app.",
  about:
    "Trilium Notes is a note-taking app for building a large personal knowledge base. Notes sit in a tree as deep as you like, and one note can appear in several places at once. A note can be rich text, Markdown-style code, a canvas, a mind map, a Mermaid diagram, a table or a saved search, with attributes and relations that link notes together and power templates and scripts. Full-text search, a day-by-day journal, note history, protected notes encrypted with a separate password, and web clipping come built in.\n\nIt suits anyone whose notes have outgrown a flat list: researchers, developers keeping runbooks and snippets, writers planning projects. This template runs the community-maintained TriliumNext server, so you use Trilium from any browser at your address, and the Trilium desktop app on your computers syncs with it. Everything lives in one SQLite database on a volume, with Trilium's own daily, weekly and monthly backups beside it.",
  replaces: [
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month, billed yearly",
    },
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Trilium uses about 60 MB of memory for one person, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Trilium address, shown on the trilium service in the dashboard, once the deploy finishes.",
    "Pick a language and choose **Continue**, then **New knowledge base**, and **With demo content** (to explore) or **Empty**. Do this right after the deploy, since until you set a password anyone with the address could set up the instance.",
    "Under **Set password**, choose the password you'll sign in with and choose **Set password**, then log in with it.",
    "Right-click **root** in the note tree and choose **Insert child note**. Give it a title and write in the editor; Trilium saves as you type.",
    "To sync the Trilium desktop app, install it on your computer and choose **Connect to an existing server** on its first screen, with your address and the same password.",
  ],
  faqs: [
    {
      q: "Is self-hosted Trilium Notes free?",
      a: "Yes. Trilium is open source under the AGPL-3.0, with no paid edition and no limit on notes or attachments. You pay your hosting provider for the server.",
    },
    {
      q: "Is this Trilium or TriliumNext?",
      a: "Both names mean the same app now. The original Trilium by zadam went into maintenance in 2024, and the community fork TriliumNext took over development and the Trilium name. This template runs TriliumNext's `triliumnext/trilium` image, which opens databases made by older Trilium versions and upgrades them.",
    },
    {
      q: "Who can open my Trilium?",
      a: "Only someone with the password. Trilium is a single-user app with one password and no accounts, so anyone with the address sees only the sign-in page. Until the first setup is done, though, whoever opens the address first chooses the password, so finish setup right after the deploy. Trilium keeps its own sign-in, so there's no Ployz login in front of it, and the desktop app and mobile browsers sign in with the same password.",
    },
    {
      q: "How do I sync the Trilium desktop app?",
      a: "Install the desktop app from Trilium's [releases page](https://github.com/TriliumNext/Trilium/releases), and on its first screen choose **Connect to an existing server**. Enter your Trilium address and your password, and it copies your notes down and keeps them in sync both ways. Use a desktop app of the same version as the server (the main menu's **About Trilium Notes** shows it), since Trilium refuses to sync between different sync versions. An existing desktop app can sync too: enter your address as **Server address** under **Options** → **Sync** and choose **Test now**.",
    },
    {
      q: "Can scripts and other apps use my notes?",
      a: "Yes, through ETAPI, Trilium's REST API. Under **Options** → **ETAPI**, choose **Create new ETAPI token** and copy it; Trilium shows it only once. Send it as the `Authorization` header to your address under `/etapi`, such as `GET /etapi/app-info` or `POST /etapi/create-note` with a parent note, title, type and content. The Trilium Web Clipper browser extension signs in the same way. See Trilium's [ETAPI docs](https://docs.triliumnotes.org/user-guide/advanced-usage/etapi/).",
    },
    {
      q: "I forgot my Trilium password. How do I get back in?",
      a: "Trilium has no password reset email or second account, so there's no way back in from the dashboard. Keep the password in a password manager. While you're signed in, you can change it under **Options** → **Password & Auth**. Protected notes are encrypted with that password, so they can't be read without it.",
    },
    {
      q: "Where does Trilium keep my notes?",
      a: "In one SQLite database, `document.db`, on the trilium service's volume, with attachments inside it. Trilium also writes its own daily, weekly and monthly backups to a `backup` folder on the same volume. Because the data is on a volume, Trilium runs as one replica on one Server.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the trilium service in the dashboard and point its DNS at your server. Trilium doesn't store its own address, so it works on the new domain at once; change the desktop app's **Server address** under **Options** → **Sync** to match.",
    },
    {
      q: "How do I back up Trilium?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `trilium-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). A synced desktop app also holds a full copy of your notes. In Trilium, **Options** → **Backup** makes a backup on demand, and right-clicking a note and choosing **Export...** saves a subtree as HTML or Markdown.",
    },
  ],
  pairsWith: ["memos", "bookstack", "vaultwarden"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-17",
};
