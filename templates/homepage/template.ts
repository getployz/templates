import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["homepage", "gethomepage", "dashboard", "start-page", "homelab", "service widgets", "bookmarks", "self-hosted"],
  website: "https://gethomepage.dev",
  repository: "https://github.com/gethomepage/homepage",
  docs: "https://gethomepage.dev/configs/",
  author: "getployz",
  primaryKeyword: "homepage dashboard",
  secondaryKeywords: [
    "gethomepage",
    "self host homepage dashboard",
    "homepage docker",
    "homepage services.yaml",
    "homelab dashboard",
    "self hosted start page",
  ],
  title: "Self-host Homepage, the start page for all your apps",
  summary: "Run Homepage on your own server: every app you host on one page, with live status, service widgets, bookmarks and search, behind your Ployz login.",
  about:
    "Homepage is a fast, static start page for the apps and sites you run. Each one gets a tile with its link, a live up or down dot, and, for more than 100 apps such as Immich, Jellyfin, Uptime Kuma, Grafana, Paperless-ngx and Home Assistant, a widget with its own numbers: library sizes, queue lengths, monitors down. A bar across the top holds the date, the weather, a search box and other info widgets, and bookmarks sit underneath.\n\nIt suits anyone hosting more than a couple of apps who wants one address to start from instead of a folder of browser bookmarks. Homepage calls the apps' APIs from the server, so API keys stay out of the browser.\n\nThis template runs Homepage's official image with a starter page in its config files, on your domain with https. Homepage's own sign-in is off here, so the Ployz login keeps the page and the keys behind it yours. You change the page by editing `services.yaml` and the other files in the dashboard and deploying.",
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Homepage used about 120 MB of memory on our test deploy, so it fits beside the apps it links to.",
  },
  firstSteps: [
    "Open your Homepage address, shown on the homepage service in the dashboard.",
    "Choose **Continue with Ployz** and sign in. Homepage opens on the starter page: a greeting, the date, London's weather and a search box across the top, a few example services with live status dots, and bookmarks underneath.",
    "In the dashboard, open the **homepage-config** config, edit `services.yaml` and deploy. Replace the examples with the apps you run: a name, an `href` with the app's address, an `icon` and a `siteMonitor` for the status dot.",
    "Give an app a `widget:` in `services.yaml` to show its own numbers on its tile, such as Uptime Kuma's monitors or Immich's photo count. Each widget's options are in [Homepage's widget docs](https://gethomepage.dev/widgets/).",
  ],
  faqs: [
    {
      q: "Is self-hosted Homepage free?",
      a: "Yes. Homepage is open source under the GPL-3.0 and has no paid tier. You pay your hosting provider for the server, and Homepage is light enough to share a small one with the apps it links to.",
    },
    {
      q: "Who can open my Homepage?",
      a: "Only members of your Ployz organization, after **Continue with Ployz**. Homepage has no accounts of its own here, so the template puts the Ployz login on its public address. That also keeps the service widgets, which call your apps with their API keys, away from strangers. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "How do I add my apps?",
      a: "Open the **homepage-config** config on the homepage service in the dashboard, edit `services.yaml` and deploy. Each app goes under a group with a name, an `href`, an optional `icon` (such as `immich.png`, from [Dashboard Icons](https://dashboardicons.com)) and an optional `siteMonitor` URL for the status dot. If a file has a mistake, Homepage shows the error at the top of the page, and the file name and line are in the logs on the homepage service.",
    },
    {
      q: "How do I show an app's numbers with a widget?",
      a: "Add a `widget:` to the app in `services.yaml` with its `type`, its `url` and usually an API key, as listed for each app in [Homepage's widget docs](https://gethomepage.dev/widgets/). Homepage calls the app from your server, so for an app in the same Ployz project, use the private address shown on that service in the dashboard and its port, such as `http://<private address>:3001` for Uptime Kuma. Otherwise use the app's public https address.",
    },
    {
      q: "How do I keep API keys out of the config files?",
      a: "Add each key as a variable on the homepage service in the dashboard, with **Sealed** ticked and a name that starts with `HOMEPAGE_VAR_`, such as `HOMEPAGE_VAR_IMMICH_KEY`. Then write `{{HOMEPAGE_VAR_IMMICH_KEY}}` in `services.yaml` where the key goes, and deploy. Homepage fills it in on the server, so the key never reaches the browser.",
    },
    {
      q: "Can Homepage show my Docker containers?",
      a: "Not on Ployz. Homepage's Docker integration and its automatic service discovery read the Docker socket, and Ployz doesn't give apps the host's Docker. List your apps in `services.yaml` instead, with a `siteMonitor` for each status dot. Kubernetes discovery is off for the same reason.",
    },
    {
      q: "Why does my generated address say \"Host validation failed\" after I added a domain?",
      a: "Homepage answers only on the addresses in its `HOMEPAGE_ALLOWED_HOSTS` variable, to stop other sites from reaching its widget API through your browser. The template sets it to `${{ PLOYZ_PUBLIC_DOMAIN }}`, the service's first custom domain or, without one, its generated address. So after you add a custom domain and deploy, Homepage answers on the custom domain and refuses the generated one. To keep both, edit the variable on the homepage service to `${{ PLOYZ_PUBLIC_DOMAIN }},<generated address>` and deploy.",
    },
    {
      q: "How do I update Homepage?",
      a: "The template follows Homepage's `v2` image tag, so each deploy picks up the newest 2.x release. Your page lives in the config files, so an update keeps it as it is.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 123,
    services: {
      homepage: 123,
    },
  },
  pairsWith: ["uptime-kuma", "jellyfin", "immich"],
};

const settingsYaml = `# Homepage reads these files on start. Edit them in the dashboard and deploy.
# Every setting: https://gethomepage.dev/configs/settings/
title: Homepage
theme: dark
color: slate
headerStyle: boxed
statusStyle: dot
`;

const servicesYaml = `# Your apps, in groups. Each one is a tile with its link, and siteMonitor
# shows a dot for whether it answers. Every option: https://gethomepage.dev/configs/services/
# Give a tile your app's own numbers with a widget: https://gethomepage.dev/widgets/
- Apps:
    - Ployz:
        href: https://ployz.dev
        description: Deploy apps to your own servers
        icon: mdi-rocket-launch
        siteMonitor: https://ployz.dev
    - GitHub:
        href: https://github.com
        description: Code and releases
        icon: github.png
        siteMonitor: https://github.com

- Status:
    - Cloudflare:
        href: https://www.cloudflarestatus.com
        description: Cloudflare's status page
        icon: cloudflare.png
        siteMonitor: https://www.cloudflarestatus.com
`;

const widgetsYaml = `# The bar across the top of the page.
# Every widget: https://gethomepage.dev/widgets/info/
- greeting:
    text_size: xl
    text: Welcome home

- datetime:
    text_size: md
    format:
      dateStyle: long
      timeStyle: short

- openmeteo:
    label: London
    latitude: 51.5072
    longitude: -0.1276
    units: metric
    cache: 5

- search:
    provider: duckduckgo
    target: _blank
`;

const bookmarksYaml = `# Links at the bottom of the page, in groups.
# Every option: https://gethomepage.dev/configs/bookmarks/
- Developer:
    - GitHub:
        - abbr: GH
          href: https://github.com/
    - Ployz docs:
        - abbr: PZ
          href: https://ployz.dev/docs/

- News:
    - Hacker News:
        - abbr: HN
          href: https://news.ycombinator.com/
    - selfh.st:
        - abbr: SH
          href: https://selfh.st/
`;

const version = 1;

const app = service("homepage", {
  image: "ghcr.io/gethomepage/homepage:v2",
  template: { id: "homepage", version },
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:3000/api/healthcheck"], timeoutSeconds: 60 },
  public: {
    port: 3000,
    login: true,
    appAuthOff: "Homepage's own sign-in is off unless HOMEPAGE_AUTH_ENABLED is set, and this template doesn't set it, so the Ployz login is what keeps the page and its widgets' API keys yours.",
  },
  env: {
    HOMEPAGE_ALLOWED_HOSTS: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    LOG_TARGETS: "stdout",
  },
});

export default template({
  id: "homepage",
  version,
  requires: ["login"],
  appVersion: "2",
  name: "Homepage",
  description: "A fast, self-hosted start page for your apps, with live status, widgets for over 100 services, bookmarks and search.",
  category: "productivity",
  icon: "homepage",
  services: [app],
  configs: [
    config(
      "config",
      [
        { name: "settings.yaml", content: settingsYaml },
        { name: "services.yaml", content: servicesYaml },
        { name: "widgets.yaml", content: widgetsYaml },
        { name: "bookmarks.yaml", content: bookmarksYaml },
        { name: "docker.yaml", content: "# Ployz gives apps no Docker socket, so Homepage reads no containers here.\n" },
        { name: "kubernetes.yaml", content: "# Homepage reads no Kubernetes cluster here.\n" },
        { name: "proxmox.yaml", content: "# Add a Proxmox server here: https://gethomepage.dev/configs/proxmox/\n" },
        { name: "custom.css", content: "/* Your own styles for Homepage: https://gethomepage.dev/configs/custom-css-js/ */\n" },
        { name: "custom.js", content: "// Your own script for Homepage: https://gethomepage.dev/configs/custom-css-js/\n" },
      ],
      [{ service: "homepage", path: "/app/config" }],
    ),
  ],
  groups: [group("Homepage", ["homepage"])],
});
