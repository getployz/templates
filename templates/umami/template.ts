import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["umami", "analytics", "privacy", "web"],
  website: "https://umami.is",
  repository: "https://github.com/umami-software/umami",
  docs: "https://umami.is/docs",
  author: "getployz",
  primaryKeyword: "umami self hosted",
  secondaryKeywords: [
    "self host umami",
    "umami docker",
    "umami hosting",
    "umami analytics",
  ],
  title: "Self-host Umami analytics on your own server",
  summary: "Run Umami, the cookie-free Google Analytics alternative, with PostgreSQL on a server you rent. Track all your sites for the price of the server.",
  about: "Umami is website analytics without cookies. It counts page views, visitors, referrers and events, and shows them on one simple dashboard.\n\nIt suits you if you want analytics you own for a few sites or many. One Umami tracks as many websites as you add, so the cost doesn't grow with each site. This template runs Umami with PostgreSQL and gives it an https address for the tracking script.",
  replaces: [
    {
      name: "Umami Cloud Pro",
      url: "https://umami.is/pricing",
      price: "$20 a month for 1 million events",
    },
    {
      name: "Plausible Starter",
      url: "https://plausible.io/#pricing",
      price: "$9 a month for 10,000 page views",
    },
    {
      name: "Fathom",
      url: "https://usefathom.com/pricing",
      price: "$15 a month for 100,000 page views",
    },
    {
      name: "Google Analytics",
      url: "https://marketingplatform.google.com/about/analytics/",
      price: "Free",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Umami address, shown on the service in the dashboard.",
    "Sign in as `admin` with the password `umami`. Umami asks you to replace it with your own password.",
    "Choose **Websites** in the sidebar, then **Add website**.",
    "Copy its tracking code and paste it into your site's `<head>`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Umami free?",
      a: "Yes. Umami is open source under the MIT license, so you pay only for the server.",
    },
    {
      q: "How many websites can one Umami track?",
      a: "As many as you add. Each website gets its own tracking code and dashboard in the same install.",
    },
    {
      q: "Does Umami use cookies?",
      a: "No. Umami counts visitors without cookies.",
    },
    {
      q: "What is the first login?",
      a: "Umami creates a user `admin` with the password `umami` on its first start. Your first sign-in asks you to replace that password with your own.",
    },
  ],
  license: "MIT",
  verified: "2026-12-11",
  pairsWith: [
    "ghost",
    "n8n",
    "grafana",
  ],
};

import { group, hex, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "umami" });

const app = service("umami", {
  image: "ghcr.io/umami-software/umami:3",
  template: { id: "umami", version: 8 },
  healthcheck: { path: "/api/heartbeat", port: 3000, timeoutSeconds: 60 },
  public: { port: 3000 },
  env: {
    DATABASE_TYPE: "postgresql",
    DATABASE_URL: db.env.DATABASE_URL,
    APP_SECRET: hex(32),
  },
});

export default template({
  id: "umami",
  version: 8,
  requires: ["healthcheck_port"],
  appVersion: "3",
  name: "Umami",
  description: "Privacy-friendly website analytics without cookies, backed by PostgreSQL.",
  category: "analytics",
  icon: "umami",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Umami", ["umami", "postgres"])],
});
