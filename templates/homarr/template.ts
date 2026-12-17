import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, service, template, volume } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["homarr", "dashboard", "homepage", "homelab", "start-page", "bookmarks", "widgets"],
  website: "https://homarr.dev",
  repository: "https://github.com/homarr-labs/homarr",
  docs: "https://homarr.dev/docs/getting-started/",
  author: "getployz",
  primaryKeyword: "homarr dashboard",
  secondaryKeywords: [
    "self host homarr",
    "homarr docker",
    "homarr docker compose",
    "homarr hosting",
    "homelab dashboard",
    "self hosted start page",
  ],
  title: "Self-host Homarr, the homelab dashboard you build in the browser",
  summary: "Run Homarr on your own server: a drag-and-drop dashboard for your apps and services, with widgets, integrations, users and an https address.",
  about: "Homarr is a dashboard for everything you run. You build boards in the browser by dragging in app tiles, bookmarks and widgets such as the weather, a calendar, RSS feeds, notes and clocks, with no config files to write. Integrations connect it to Sonarr, Radarr, Jellyfin, Plex, Pi-hole, AdGuard Home, Home Assistant, Proxmox and dozens more, so their status, queues and stats show on the board.\n\nIt suits anyone with a homelab or a handful of self-hosted apps who wants one start page for them. It has users and groups, public or private boards, single sign-on with OIDC or LDAP, and a search bar that finds your apps and searches the web.\n\nThis template runs the official Homarr image on your domain with https. Its database, settings and uploaded certificates live on a volume, and the key Homarr encrypts integration passwords and API keys with is generated at install. Homarr opens on its own onboarding, where you create the admin account.",
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Homarr used about 250 MB of memory on our test deploy, so it fits beside other apps on it.",
  },
  firstSteps: [
    "Open your Homarr address, shown on the homarr service in the dashboard, right after the deploy.",
    "Homarr opens its onboarding. Choose **Get started**, then create the admin account. Whoever creates the administrator first becomes the admin, so do it right away.",
    "Go through the rest of onboarding: pick a language and theme, skip the integrations you don't use yet, name your first board and build it. Homarr opens the new board.",
    "Choose **Edit board** (the pencil), then the **+** menu: **Add app** puts a tile for one of your services on the board, with a dot that shows whether it answers, and **Add widget** adds the weather, a calendar, RSS feeds, notes and more. Choose **Save board** when you're done.",
  ],
  faqs: [
    {
      q: "Is self-hosted Homarr free?",
      a: "Yes. Homarr is open source under the Apache-2.0 license and has no paid tier. You pay your hosting provider for the server, and a small one is enough.",
    },
    {
      q: "Who can open my Homarr?",
      a: "Homarr keeps its own accounts. Whoever creates the administrator in onboarding is the admin, and boards are private until you make one public in its settings. Add more people under **Management** → **Users**, or add OIDC or LDAP single sign-on with the `AUTH_*` variables on the homarr service, as [Homarr's single sign-on docs](https://homarr.dev/docs/advanced/single-sign-on/) describe.",
    },
    {
      q: "Does the Docker integration work?",
      a: "No. Homarr's Docker page and container widgets need the Docker socket, and Ployz doesn't give apps the host's Docker. The template turns the Docker page off. App tiles can still ping your services and show whether they're up.",
    },
    {
      q: "Can Homarr reach my other apps on Ployz?",
      a: "Yes. App tiles open your apps' public addresses in the browser. Integrations run from the Homarr server, so they can call an app's public address, or its private address when the app is in the same environment, which skips the internet.",
    },
    {
      q: "Where does Homarr keep its data?",
      a: "In SQLite on the homarr-data volume, with Homarr's cache and any certificates you trust under **Management** → **Tools** → **Certificates**. Ployz snapshots the volume every hour. Integration passwords and API keys are encrypted with a key the template generated at install.",
    },
    {
      q: "Why SQLite and not PostgreSQL?",
      a: "This template runs Homarr's default single-container setup: SQLite and Homarr's built-in Redis, both on the volume, so it runs one replica. Homarr can also run several replicas on PostgreSQL with a shared Redis, which this template doesn't set up; a dashboard for one household or team rarely needs it.",
    },
    {
      q: "I forgot the admin password. What now?",
      a: "Another admin can reset it under **Management** → **Users**. Homarr sends no email, so there's no reset link: make a second admin before you need one.",
    },
    {
      q: "How do I update Homarr?",
      a: "The template follows Homarr's `v2` image tag, so each deploy picks up the latest v2 release, and Homarr migrates its database when it starts.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["uptime-kuma", "jellyfin", "searxng"],
};

const version = 1;

const app = service("homarr", {
  image: "ghcr.io/homarr-labs/homarr:v2",
  template: { id: "homarr", version },
  healthcheck: { path: "/api/health/live", port: 7575, timeoutSeconds: 120 },
  public: { port: 7575 },
  env: {
    SECRET_ENCRYPTION_KEY: hex(32),
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ENABLE_DOCKER: "false",
  },
});

export default template({
  id: "homarr",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "Homarr",
  description: "A homelab dashboard you build in the browser, with app tiles, widgets and integrations for your services.",
  category: "productivity",
  icon: "homarr",
  services: [app],
  volumes: [volume("homarr-data", [{ service: "homarr", path: "/appdata" }], { sizeGb: 2 })],
  groups: [group("Homarr", ["homarr"])],
});
