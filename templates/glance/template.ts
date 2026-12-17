import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, service, template } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["glance", "dashboard", "homepage", "start-page", "rss", "feeds", "self-hosted"],
  website: "https://github.com/glanceapp/glance",
  repository: "https://github.com/glanceapp/glance",
  docs: "https://github.com/glanceapp/glance/blob/main/docs/configuration.md",
  author: "getployz",
  primaryKeyword: "glance dashboard",
  secondaryKeywords: [
    "self host glance",
    "glance docker",
    "glance docker compose",
    "glance homepage",
    "self hosted start page",
    "self hosted rss dashboard",
  ],
  title: "Self-host Glance, the dashboard for your feeds",
  summary: "Run Glance on your own server: RSS, Hacker News, YouTube, weather, markets and GitHub releases on one fast page, behind your Ployz login.",
  about: "Glance is a small, fast dashboard that puts the things you check every day on one page: RSS feeds, Hacker News and Lobsters, YouTube uploads, the weather, stock and crypto prices, GitHub releases, a calendar and many more widgets. It's a single Go binary that uses little memory, and the page loads in about a second.\n\nIt suits anyone who wants a personal start page or homelab dashboard instead of a dozen open tabs. You lay it out in one YAML file: pages, columns and widgets, each with its own options.\n\nThis template runs the official Glance image with a starter page already in its `glance.yml`, on your domain with https. Glance has no accounts of its own, so the Ployz login keeps the page yours. You change the page by editing `glance.yml` in the dashboard and deploying.",
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Glance used about 10 MB of memory on our test deploy, so it fits beside your other apps on it.",
  },
  firstSteps: [
    "Open your Glance address, shown on the glance service in the dashboard.",
    "Choose **Continue with Ployz** and sign in. Glance opens on the starter page: a calendar, RSS feeds, Hacker News and Lobsters, YouTube uploads, the weather in London, market prices and GitHub releases.",
    "In the dashboard, open the **glance-config** config, edit `glance.yml` and deploy. Start with the weather widget's `location`, then swap the feeds, channels and repositories for your own.",
    "Add more pages under `pages:` in the same file. Each page shows up as a tab at the top of Glance.",
  ],
  faqs: [
    {
      q: "Is self-hosted Glance free?",
      a: "Yes. Glance is open source under the AGPL-3.0 and has no paid tier. You pay your hosting provider for the server, and Glance is light enough to share a small one with other apps.",
    },
    {
      q: "Who can open my Glance page?",
      a: "Only members of your Ployz organization, after **Continue with Ployz**. Glance has no accounts of its own, so the template puts the Ployz login on its public address. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "How do I change the widgets?",
      a: "Open the **glance-config** config on the glance service in the dashboard, edit `glance.yml` and deploy. Every widget type and its options are in [Glance's configuration docs](https://github.com/glanceapp/glance/blob/main/docs/configuration.md). If the file has a mistake, Glance won't start, so the deploy fails and the logs on the glance service say what's wrong.",
    },
    {
      q: "Do I need Docker Compose to run Glance?",
      a: "No. This template is the setup from Glance's `docker-compose.yml`: the official `glanceapp/glance` image with your `glance.yml` mounted at `/app/config`. You deploy it from the dashboard, and Ployz adds https and the login.",
    },
    {
      q: "Can Glance show my Docker containers?",
      a: "Not on Ployz. The Docker containers widget needs the Docker socket, and Ployz doesn't give apps the host's Docker. Use the `monitor` widget to show whether your sites and apps are up instead.",
    },
    {
      q: "Why does a widget say it couldn't fetch data?",
      a: "The site behind it refused your server or limited it. Reddit blocks most server addresses, so the `reddit` widget usually shows \"could not solve reddit challenge\" on a rented server; the starter page leaves it out. GitHub allows 60 requests an hour without a token, so a `releases` widget with many repositories can hit that: add a read-only GitHub token as `token:` on the widget. Glance caches each widget, so it tries again when its cache runs out.",
    },
    {
      q: "Can I keep secrets such as API tokens out of glance.yml?",
      a: "Yes. Add it as a variable on the glance service in the dashboard with **Sealed** ticked, and give it an uppercase name such as `GITHUB_TOKEN`. Then write `${GITHUB_TOKEN}` in `glance.yml` where the value goes, such as `token: ${GITHUB_TOKEN}` on a `releases` widget. Glance fills it in when it starts, and leaves a lowercase name as plain text.",
    },
    {
      q: "How do I update Glance?",
      a: "This template pins a Glance release, because Glance publishes no major or minor image tags. Updates arrive as new versions of the template.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["uptime-kuma", "searxng", "ntfy"],
};

const glanceYml = `# Glance reads this file on start. Edit it in the dashboard and deploy.
# Every widget and option: https://github.com/glanceapp/glance/blob/main/docs/configuration.md
pages:
  - name: Home
    columns:
      - size: small
        widgets:
          - type: calendar
            first-day-of-week: monday

          - type: rss
            limit: 10
            collapse-after: 3
            cache: 12h
            feeds:
              - url: https://selfh.st/rss/
                title: selfh.st
                limit: 4
              - url: https://ciechanow.ski/atom.xml
              - url: https://www.joshwcomeau.com/rss.xml
                title: Josh Comeau
              - url: https://samwho.dev/rss.xml

      - size: full
        widgets:
          - type: group
            widgets:
              - type: hacker-news
              - type: lobsters

          - type: videos
            channels:
              - UCsBjURrPoezykLs9EqgamOA # Fireship
              - UCR-DXc1voovS8nhAvccRZhg # Jeff Geerling
              - UCHnyfMqiRRG1u-2MsSQLbXA # Veritasium

      - size: small
        widgets:
          - type: weather
            location: London, United Kingdom
            units: metric
            hour-format: 24h

          - type: markets
            markets:
              - symbol: SPY
                name: S&P 500
              - symbol: BTC-USD
                name: Bitcoin
              - symbol: NVDA
                name: NVIDIA

          - type: releases
            cache: 1d
            repositories:
              - glanceapp/glance
              - immich-app/immich
              - go-gitea/gitea
`;

const version = 1;

const app = service("glance", {
  image: "glanceapp/glance:v0.8.8",
  template: { id: "glance", version },
  healthcheck: { path: "/api/healthz", port: 8080 },
  public: {
    port: 8080,
    login: true,
    appAuthOff: "Glance has no accounts unless its config adds an auth section, and this one doesn't, so the Ployz login is what keeps the page yours.",
  },
});

export default template({
  id: "glance",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.8.8",
  name: "Glance",
  description: "A fast, self-hosted dashboard that puts your RSS feeds, news, videos, weather and markets on one page.",
  category: "productivity",
  icon: "glance",
  services: [app],
  configs: [config("config", [{ name: "glance.yml", content: glanceYml }], [{ service: "glance", path: "/app/config" }])],
  groups: [group("Glance", ["glance"])],
});
