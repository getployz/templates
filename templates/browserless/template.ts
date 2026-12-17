import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("browserless", {
  image: "ghcr.io/browserless/chromium:v2.66.0",
  template: { id: "browserless", version },
  healthcheck: { command: 'curl -fsS -o /dev/null -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3000/active', timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    TOKEN: inputRef("TOKEN"),
    EXTERNAL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CONCURRENT: "5",
    QUEUED: "10",
    TIMEOUT: "60000",
    DEBUG: "browserless*,-**:trace,-**:verbose",
  },
});

export default template({
  id: "browserless",
  version,
  appVersion: "2.66",
  name: "Browserless",
  description: "Headless Chromium as a service: connect Puppeteer or Playwright over a secure WebSocket, or take screenshots and PDFs with one HTTP request.",
  category: "development",
  icon: "browserless",
  inputs: [
    input.secret("TOKEN", {
      label: "API token",
      hint: "At least 24 characters: letters, numbers, dashes (-) and underscores (_) only. Your scripts connect with it, so save it in your password manager.",
      minLength: 24,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [app],
  groups: [group("Browserless", ["browserless"])],
});

export const meta: TemplateMeta = {
  tags: ["browserless", "headless chrome", "chromium", "puppeteer", "playwright", "web scraping", "screenshots", "pdf"],
  website: "https://www.browserless.io",
  repository: "https://github.com/browserless/browserless",
  docs: "https://docs.browserless.io/enterprise/docker/overview",
  author: "getployz",
  primaryKeyword: "browserless self hosted",
  secondaryKeywords: [
    "self host browserless",
    "browserless docker",
    "headless chrome docker",
    "puppeteer server",
    "playwright server",
    "remote chromium",
  ],
  title: "Self-host Browserless: headless Chromium for Puppeteer and Playwright",
  summary: "Run Browserless on a server you rent: a headless Chromium your Puppeteer and Playwright scripts connect to over wss, with screenshot, PDF and scrape APIs.",
  about:
    "Browserless runs headless Chromium as a service. Instead of installing Chrome next to every script, your Puppeteer or Playwright code connects to Browserless over a WebSocket and drives a fresh browser there, which closes when the script disconnects. It also has REST APIs that do common jobs in one request: `/screenshot`, `/pdf`, `/content` for the rendered HTML, `/scrape` and `/function` to run your own code. Automation tools such as n8n can call its REST APIs over https.\n\nThis template runs the official `ghcr.io/browserless/chromium` image on an https address, locked with an API token you choose at install. It keeps nothing on disk, runs up to 5 browsers at once and queues 10 more, and ends a session after 60 seconds.",
  replaces: [
    {
      name: "Browserless Prototyping",
      url: "https://www.browserless.io/pricing",
      price: "$25 a month billed yearly, for about 165 browser hours",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Each open page uses roughly 100 to 300 MB of memory, so pick more memory for more than a few browsers at once.",
  },
  firstSteps: [
    "Once the deploy finishes, copy the address shown on the browserless service in the dashboard. Opening it in a browser shows a 404 page: Browserless is an API, and you reach it with your token.",
    "Open `https://<your address>/docs/` to read the API, then `https://<your address>/debugger/?token=<your token>` to try a script in Browserless's in-browser editor and watch the page it drives.",
    "Take your first screenshot from any computer: `curl -X POST \"https://<your address>/screenshot?token=<your token>\" -H \"Content-Type: application/json\" -d '{\"url\": \"https://example.com\"}' -o example.png`.",
    "Point Puppeteer at it with `puppeteer.connect({ browserWSEndpoint: \"wss://<your address>?token=<your token>\" })`, or Playwright with `chromium.connectOverCDP(\"wss://<your address>?token=<your token>\")`, and run your script as you would against a local Chrome.",
  ],
  faqs: [
    {
      q: "Is self-hosted Browserless free?",
      a: "Browserless is source-available under the Server Side Public License (SSPL) or a commercial license. Browserless offers the free image for open-source projects, prototyping and evaluation. Using it in closed-source commercial sites, apps or CI needs Browserless's commercial license, as does offering Browserless itself as a service without publishing the source of everything you run it with. You pay your hosting provider for the server.",
    },
    {
      q: "Where do I find my token?",
      a: "It's the API token you typed at install; Ployz seals it, so the dashboard can't show it again. If you've lost it, set a new value for `TOKEN` on the browserless service in the dashboard and deploy, then update your scripts.",
    },
    {
      q: "Who can use my Browserless?",
      a: "The browser WebSocket and the REST APIs need your token, as `?token=` in the URL or an `Authorization: Bearer` header, and answer 401 without it. The `/docs` and `/debugger` pages load for anyone, but the debugger needs the token to run anything. Browserless has its own token auth because scripts connect to it, so there's no Ployz login in front of it. Anyone with the token can make your server open any website, including addresses on your Servers' private network, so keep it as secret as a password.",
    },
    {
      q: "How do I connect Puppeteer?",
      a: "Use `puppeteer-core` and connect instead of launching: `const browser = await puppeteer.connect({ browserWSEndpoint: \"wss://<your address>?token=<your token>\" })`. Then open pages as usual, and call `browser.close()` when you're done so the browser frees its slot. Browserless follows Puppeteer's current releases; this version is built for Puppeteer 26.",
    },
    {
      q: "How do I connect Playwright?",
      a: "With `chromium.connectOverCDP(\"wss://<your address>?token=<your token>\")`, which works with any recent Playwright. For Playwright's own protocol, use `chromium.connect(\"wss://<your address>/chromium/playwright?token=<your token>\")` with Playwright 1.61 to 1.65, the versions this release supports.",
    },
    {
      q: "How many browsers can run at once?",
      a: "Five at a time, with ten more waiting in a queue; a request past that gets `429 Too Many Requests`. Each session ends after 60 seconds. Change `CONCURRENT`, `QUEUED` and `TIMEOUT` (in milliseconds) on the browserless service in the dashboard and deploy. Each page can use a few hundred MB of memory, so raise `CONCURRENT` only on a bigger server.",
    },
    {
      q: "Does it keep cookies or downloads between sessions?",
      a: "No. Each session starts with an empty profile, and the service keeps nothing on disk, so a redeploy loses nothing. To stay signed in to a site, save its cookies in your script and set them again in the next session.",
    },
    {
      q: "Can n8n or other apps use it?",
      a: "Yes. Apps on your Servers can use the public `wss://` address with the token, as any script does. In n8n, an **HTTP Request** node can call `/screenshot`, `/pdf` or `/content` with the token. A tool that only talks to Browserless's own cloud, with no address setting, can't use your server.",
    },
  ],
  pairsWith: ["n8n"],
  license: "SSPL-1.0",
  licenseNote: "Browserless is source-available under the Server Side Public License or a commercial license: free for open-source projects, prototyping and evaluation; closed-source commercial use needs Browserless's commercial license.",
  verified: "2026-12-17",
};
