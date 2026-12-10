import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["uptime-kuma", "monitoring", "uptime", "status-page", "alerts"],
  website: "https://uptime.kuma.pet",
  repository: "https://github.com/louislam/uptime-kuma",
  docs: "https://github.com/louislam/uptime-kuma/wiki",
  author: "getployz",
  primaryKeyword: "uptime kuma self hosted",
  secondaryKeywords: [
    "self host uptime kuma",
    "uptime kuma docker",
    "uptime kuma hosting",
    "self hosted status page",
    "uptime monitoring",
  ],
  title: "Self-host Uptime Kuma on your own server",
  summary: "Run Uptime Kuma on a server you rent: monitor your sites and APIs, get alerts, and publish status pages, with no per-monitor fees.",
  about: "Uptime Kuma checks that your websites, APIs, ports and certificates are up, and alerts you on Slack, Discord, Telegram, email and 90 other channels when one goes down.\n\nIt also publishes public status pages, so your users can see what's up without asking. This template runs Uptime Kuma with its data on a small volume and an https address for your status pages.",
  replaces: [
    {
      name: "UptimeRobot Solo",
      url: "https://uptimerobot.com/pricing/",
      price: "$12 a month, billed yearly, for 10 monitors",
    },
    {
      name: "UptimeRobot Team",
      url: "https://uptimerobot.com/pricing/",
      price: "$39 a month, billed yearly, for 100 monitors",
    },
    {
      name: "Atlassian Statuspage Hobby",
      url: "https://www.atlassian.com/software/statuspage/pricing",
      price: "$29 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 5,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Uptime Kuma fits beside other apps on it.",
  },
  firstSteps: [
    "Open your Uptime Kuma address, shown on the service in the dashboard, right after the deploy.",
    "Create the Uptime Kuma admin account with a strong password. The first person to open the address sets the username and password.",
    "Choose **Add New Monitor**, pick **HTTP(s)**, and enter the address of a site you want to watch.",
    "Under **Status Pages**, create a page and add your monitor. Anyone can open it at `/status/<slug>` on your address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Uptime Kuma free?",
      a: "Yes. Uptime Kuma is open source under the MIT license, so you pay only for the server, however many monitors you add.",
    },
    {
      q: "Who can open my Uptime Kuma?",
      a: "Anyone can read your status pages and badges. Push monitor URLs carry a secret token, so share them only with the services that push to them. The admin asks for the Uptime Kuma account you create on first open, so open the address right after the deploy and set a strong password.",
    },
    {
      q: "Can I put a status page on my own domain?",
      a: "Yes. Add a custom domain to the service in the dashboard, then add the same domain to the status page in Uptime Kuma. Visitors to that domain land on the status page.",
    },
    {
      q: "Where does Uptime Kuma keep its data?",
      a: "In SQLite on the service's volume, with uploaded status page logos. Ployz snapshots the volume every hour.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "grafana",
    "n8n",
  ],
};

import { group, service, template, volume } from "../../src/helpers.ts";

const app = service("uptime-kuma", {
  image: "louislam/uptime-kuma:2",
  template: { id: "uptime-kuma", version: 1 },
  healthcheck: { path: "/api/entry-page", timeoutSeconds: 120 },
  public: {
    port: 3001,
    ownLogin: "Uptime Kuma can't turn its own accounts off at install, and its status pages, badges and push URLs must stay public, so it keeps its own login and the first visitor creates the admin.",
  },
  env: {
    PORT: "3001",
    UPTIME_KUMA_DB_TYPE: "sqlite",
  },
});

export default template({
  id: "uptime-kuma",
  version: 1,
  appVersion: "2",
  name: "Uptime Kuma",
  description: "Uptime monitoring with alerts and public status pages.",
  category: "observability",
  icon: "uptime-kuma",
  services: [app],
  volumes: [volume("uptime-kuma-data", [{ service: "uptime-kuma", path: "/app/data" }], { sizeGb: 1 })],
  groups: [group("Uptime Kuma", ["uptime-kuma"])],
});
