import { group, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("it-tools", {
  image: "corentinth/it-tools:2024.10.22-7ca5933",
  template: { id: "it-tools", version },
  healthcheck: { path: "/", port: 80, timeoutSeconds: 60 },
  public: { port: 80 },
});

export default template({
  id: "it-tools",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2024.10.22",
  name: "IT-Tools",
  description: "A collection of handy developer tools in one web page, from JWT and Base64 decoders to UUID, hash and cron helpers, that run entirely in your browser.",
  category: "development",
  icon: "it-tools",
  services: [app],
  groups: [group("IT-Tools", ["it-tools"])],
});

export const meta: TemplateMeta = {
  tags: ["it-tools", "developer tools", "converter", "jwt decoder", "base64", "uuid generator", "hash", "cron", "regex", "json"],
  website: "https://it-tools.tech",
  repository: "https://github.com/CorentinTh/it-tools",
  docs: "https://github.com/CorentinTh/it-tools#readme",
  author: "getployz",
  primaryKeyword: "it-tools self hosted",
  secondaryKeywords: ["it-tools docker", "self host it-tools", "self hosted developer tools", "online developer tools", "jwt decoder self hosted", "deploy it-tools"],
  title: "Self-host IT-Tools, handy developer tools that run in your browser",
  summary: "Run IT-Tools on your own server: dozens of developer tools such as JWT, Base64, UUID, hash, cron and JSON helpers, with nothing you paste leaving your browser.",
  about:
    "IT-Tools gathers the small utilities developers and admins reach for every day into one fast web page. Decode a JWT, encode or decode Base64 and URLs, generate UUIDs, ULIDs, passwords and hashes, read a crontab expression in plain words, convert between JSON, YAML, TOML and XML, format SQL, test a regex, work out an IPv4 subnet, make a QR code, compare two texts and much more, each with a clean form and a copy button.\n\nEvery tool runs in your browser. The server only hands out the same static page to everyone, so the tokens, keys and logs you paste in never leave your machine, which is the point of hosting it yourself instead of pasting secrets into a random website. This template runs IT-Tools' official image, a small nginx with the built app, with no database and no volume.",
  minServer: {
    memoryGb: 0.5,
    diskGb: 5,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for many other apps; IT-Tools itself uses a few megabytes of memory.",
  },
  firstSteps: [
    "Open your IT-Tools address, shown on the it-tools service in the Ployz dashboard, once the deploy finishes. There's no sign-up: the list of tools opens straight away.",
    "Search for a tool with the box at the top, or press **Ctrl + K** (**⌘K** on a Mac), and open it. Try **JWT parser**: paste a token and read its header and claims. The tool works in your browser, so nothing you paste is sent to the server.",
    "Choose the heart on any tool you use often. Favorites appear at the top of the home page in this browser, and the address of each tool works as a bookmark to share with your team.",
  ],
  faqs: [
    {
      q: "Is self-hosted IT-Tools free?",
      a: "Yes. IT-Tools is open source under the GPL-3.0 license, and every tool is free with no account or limit. You pay your hosting provider for the server.",
    },
    {
      q: "Is it safe to paste tokens and keys into IT-Tools?",
      a: "Yes, on your own copy. Every tool runs as JavaScript in your browser, so what you paste into the JWT parser, the hash generator or the Base64 decoder never leaves your machine. The server only sends the page itself and keeps no logs of what you type. The template's image has IT-Tools' page-view tracking off, so the page doesn't report visits to plausible.io. One tool, ASCII Art Text, loads its fonts from unpkg.com, which sends only the font name, never your text.",
    },
    {
      q: "Who can open my IT-Tools?",
      a: "Anyone with the address. IT-Tools has no accounts and keeps nothing on the server: favorites, recent inputs and the theme live in each visitor's own browser, so a visitor sees an empty copy of the tools, never what you typed. That's why there's no Ployz login in front of it, and you can share a tool's address with a colleague outside your Ployz organization. Visitors use your server's bandwidth for the page, a few megabytes each.",
    },
    {
      q: "Which tools are included?",
      a: "86 in this release, grouped as Crypto (token, hash, UUID and ULID generators, bcrypt, encryption, BIP39), Converter (Base64, dates, colors, cases, JSON, YAML, TOML, XML, Markdown), Web (URL encoding, JWT parser, HTTP status codes, user-agent parser, Basic auth, OTP codes), Images and videos (QR and Wi-Fi QR codes, SVG placeholders, camera recorder), Development (crontab, regex tester, SQL and JSON formatters, Docker run to compose), Network (IPv4 subnets and ranges, IPv6 ULA, MAC lookup), Math, Measurement, Text and Data. The home page lists all of them.",
    },
    {
      q: "Where is my data stored?",
      a: "In your browser's local storage, not on the server. The it-tools service has no database and no volume. Clearing your browser's site data resets favorites and saved inputs, and nothing is lost on the server when you redeploy.",
    },
    {
      q: "Why does the template pin IT-Tools 2024.10.22?",
      a: "IT-Tools publishes its Docker image only as full release tags such as `2024.10.22-7ca5933`, plus `latest` and `nightly`. 2024.10.22 is the newest release, and the template follows releases rather than nightly builds. The app is a static page with no data on the server, so moving to a newer release later loses nothing.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the it-tools service in the dashboard and point its DNS at your server. IT-Tools doesn't need to know its address, so it works on the new domain without other changes.",
    },
  ],
  pairsWith: ["excalidraw", "stirling-pdf", "hoppscotch", "cyberchef", "privatebin"],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
};
