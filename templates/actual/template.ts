import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("actual", {
  image: "actualbudget/actual-server:26.12.0",
  template: { id: "actual", version },
  healthcheck: { path: "/health", port: 5006, timeoutSeconds: 60 },
  public: { port: 5006 },
  env: {
    ACTUAL_DATA_DIR: "/data",
  },
});

export default template({
  id: "actual",
  version,
  requires: ["healthcheck_port"],
  appVersion: "26.12",
  name: "Actual Budget",
  description: "A local-first envelope budgeting app, a YNAB alternative, with its sync server so every device shares one budget.",
  category: "productivity",
  icon: "actual",
  services: [app],
  volumes: [volume("data", [{ service: "actual", path: "/data" }], { sizeGb: 2 })],
  groups: [group("Actual Budget", ["actual"])],
});

export const meta: TemplateMeta = {
  tags: ["actual", "actual budget", "budgeting", "personal finance", "envelope budgeting", "ynab alternative"],
  website: "https://actualbudget.org",
  repository: "https://github.com/actualbudget/actual",
  docs: "https://actualbudget.org/docs/",
  author: "getployz",
  primaryKeyword: "actual budget docker",
  secondaryKeywords: [
    "self host actual budget",
    "actual budget server",
    "actual budget docker compose",
    "actual budget hosting",
    "ynab alternative self hosted",
    "self hosted budgeting app",
  ],
  title: "Self-host Actual Budget with Docker, a YNAB alternative",
  summary: "Run Actual Budget's sync server on a server you rent: envelope budgeting like YNAB, synced across your laptop and phone, with no subscription.",
  about:
    "Actual Budget is a personal finance app built on envelope budgeting: you give every dollar a job, track what you spend against it, and move money between categories when life happens. It has accounts, transactions with rules that tidy up payees, scheduled bills, reports, CSV, OFX and QIF import, and optional bank sync.\n\nActual is local-first. Your budget lives in the browser on each device and keeps working offline, and the sync server you run here keeps every device's copy in step and holds a backup of each budget. This template runs Actual's official server image with the budgets on a small volume and an https address, which Actual needs before a browser will run it. You set the server password the first time you open it, and you can turn on end-to-end encryption so even the server can't read your budget.",
  replaces: [
    {
      name: "YNAB",
      url: "https://www.ynab.com/pricing",
      price: "$14.99 a month, or $109 a year",
    },
    {
      name: "Monarch Core",
      url: "https://www.monarch.com/pricing",
      price: "$99.99 a year",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The Actual server uses about 100 MB of memory, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Actual address, shown on the actual service in the dashboard, right after the deploy.",
    "Set the server password on Actual's first screen and choose **OK**. Whoever opens the address first sets it, so do it right away, and keep the password in a password manager.",
    "Choose **Start budgeting** to create a budget. Close the welcome tips, choose **Add account** → **Create a local account**, name your checking account, enter its balance and choose **Create**.",
    "In the account, choose **Add New**, fill in the payee, notes, category and payment, and choose **Add**. On the **Budget** page, give that category money to spend.",
    "Open the same address on your phone or another computer, sign in with the server password and pick the budget from the list. Each device sends its changes to the server as you make them, and picks up the others' when it syncs; choose the sync icon (two arrows) at the top to sync now.",
  ],
  faqs: [
    {
      q: "Is self-hosted Actual Budget free?",
      a: "Yes. Actual is open source under the MIT license, with no paid edition and no limit on budgets or devices. You pay your hosting provider for the server.",
    },
    {
      q: "What does the server do, if Actual runs in the browser?",
      a: "It serves the app, signs you in and syncs. Each device keeps a full copy of the budget and works offline, and sends its changes to the server, which passes them on to your other devices and keeps the latest copy of each budget. A new device downloads the budget from the server, so the server is also your backup.",
    },
    {
      q: "Who can open my Actual?",
      a: "Anyone with the address sees the sign-in screen, and only someone with the server password gets past it. The first person to open a fresh install sets that password, so set it right after the deploy. Actual keeps its own password, so there's no Ployz login in front of it, and the phone and desktop apps sign in with the server password too. Change it from the **Server online** menu at the top right → **Change password**.",
    },
    {
      q: "Can someone with access to the server read my budget?",
      a: "Not if you turn on end-to-end encryption. Open a budget, choose **Settings**, and under **End-to-end encryption** choose **Enable encryption**. Actual then encrypts your budget with a password before it leaves your device, so the server only stores data it can't read. Use a different password from the server password, and don't lose it: nobody can recover an encrypted budget without it.",
    },
    {
      q: "Can I import from YNAB or another app?",
      a: "Yes. When you create a budget, choose **Import my budget** to bring in a YNAB 4 or nYNAB export, or an Actual export. In an account, **Import** reads CSV, OFX, QFX, QIF and CAMT.053 files from your bank.",
    },
    {
      q: "Does Actual sync with my bank?",
      a: "It can, through SimpleFIN Bridge in the US and Canada, GoCardless (Nordigen) in Europe and the UK, Enable Banking, Pluggy.ai in Brazil, or Akahu in New Zealand. Each is set up under **Settings** → **Bank Sync** with that provider's own keys; SimpleFIN costs $1.50 a month or $15 a year. Bank sync is optional: entering or importing transactions works without it.",
    },
    {
      q: "I forgot the server password. How do I reset it?",
      a: "Actual sends no email, so there's no reset link. While you're still signed in on a device, set a new one from the **Server online** menu at the top right → **Change password**. Once you're signed out everywhere, neither Actual nor the dashboard can reset it, so keep the server password in a password manager.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the actual service in the dashboard and point its DNS at your server, then sign in at the new address on each device. Actual needs https, which Ployz sets up for the new domain too.",
    },
    {
      q: "How do I back up Actual?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the actual service's volume, with every budget on the server, hourly when it changes: see [Back up volumes](/docs/services/backups). In a budget, **Settings** → **Export data** also downloads a zip you can import into any Actual.",
    },
  ],
  pairsWith: ["ghostfolio", "sure", "mealie", "paperless-ngx", "nextcloud", "wallos"],
  license: "MIT",
  verified: "2026-12-17",
};
