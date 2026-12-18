import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("gotenberg", {
  image: "gotenberg/gotenberg:9",
  template: { id: "gotenberg", version },
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 60 },
  public: { port: 3000 },
  env: {
    API_ENABLE_BASIC_AUTH: "true",
    GOTENBERG_API_BASIC_AUTH_USERNAME: inputRef("USERNAME"),
    GOTENBERG_API_BASIC_AUTH_PASSWORD: inputRef("PASSWORD"),
  },
});

export default template({
  id: "gotenberg",
  version,
  requires: ["healthcheck_port"],
  appVersion: "9",
  name: "Gotenberg",
  description: "A document conversion API: turn HTML, URLs, Markdown and Office files into PDFs with Chromium and LibreOffice, then merge, split and fill them, behind basic auth.",
  category: "development",
  icon: "gotenberg",
  inputs: [
    input.string("USERNAME", {
      label: "API username",
      hint: "The username your apps send with each request. Letters, numbers, dots, dashes (-) and underscores (_) only.",
      required: true,
      default: "gotenberg",
      pattern: "[A-Za-z0-9._-]+",
    }),
    input.secret("PASSWORD", {
      label: "API password",
      hint: "At least 16 characters, with no colon (:). Your apps send it with each request, so save it in your password manager.",
      minLength: 16,
      pattern: "[^:]+",
    }),
  ],
  services: [app],
  groups: [group("Gotenberg", ["gotenberg"])],
});

export const meta: TemplateMeta = {
  tags: ["gotenberg", "pdf", "html-to-pdf", "docx-to-pdf", "document-conversion", "chromium", "libreoffice", "api"],
  website: "https://gotenberg.dev",
  repository: "https://github.com/gotenberg/gotenberg",
  docs: "https://gotenberg.dev/docs/getting-started/introduction",
  author: "getployz",
  primaryKeyword: "gotenberg self hosted",
  secondaryKeywords: [
    "gotenberg docker",
    "self host gotenberg",
    "html to pdf api",
    "docx to pdf api",
    "self hosted pdf generation api",
    "url to pdf api",
  ],
  title: "Self-host Gotenberg: an HTML, URL and Office to PDF API",
  summary: "Run Gotenberg on a server you rent: one HTTP request turns HTML, a URL, Markdown or a Word, Excel or PowerPoint file into a PDF, behind basic auth.",
  about:
    "Gotenberg is an API for making PDFs. Your app posts a form with files to it and gets a PDF back: HTML and Markdown pages and live URLs are printed by Chromium, and Word, Excel, PowerPoint, OpenDocument and around a hundred other formats are converted by LibreOffice. It also merges, splits, flattens and fills PDFs, converts them to PDF/A for archiving, and can send the result to a webhook instead of answering with it. It's the PDF engine behind many invoicing, reporting and document apps, and there are client libraries for Node.js, PHP, Go, Python, Java and .NET.\n\nThis template runs the official `gotenberg/gotenberg` image, with Chromium and LibreOffice built in, on an https address. Every request but the health check needs the username and password you choose at install. Gotenberg keeps nothing between requests, so the service has no volume.",
  replaces: [
    {
      name: "DocRaptor Premium",
      url: "https://docraptor.com/signup",
      price: "$75 a month for 1,250 documents",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Chromium and LibreOffice start on the first request that needs them and use a few hundred MB each.",
  },
  firstSteps: [
    "Once the deploy finishes, copy the address shown on the gotenberg service in the dashboard. Opening it in a browser asks for the API username and password you chose at install, then shows a one-line page: Gotenberg is an API with no UI.",
    "Make your first PDF from any computer: `curl -u <username>:<password> -F url=https://example.com https://<your address>/forms/chromium/convert/url -o example.pdf`.",
    "Convert an Office file the same way: `curl -u <username>:<password> -F files=@report.docx https://<your address>/forms/libreoffice/convert -o report.pdf`.",
    "Point your app or a Gotenberg client library at `https://<your address>` with the same username and password. Apps in the same Ployz project can use the service's private address on port 3000 instead.",
  ],
  faqs: [
    {
      q: "Is self-hosted Gotenberg free?",
      a: "Yes. Gotenberg is open source under the MIT license, with no paid edition or usage limits. You pay your hosting provider for the server.",
    },
    {
      q: "Who can use my Gotenberg?",
      a: "Only someone with the API username and password: every route but `/health` answers 401 without them. Gotenberg has its own basic auth because apps call it, so there's no Ployz login in front of it. Anyone with the password can make your server open any URL, including addresses on your Servers' private network, so keep it as secret as any other password.",
    },
    {
      q: "Where do I find the password?",
      a: "It's the password you typed at install; Ployz seals it, so the dashboard can't show it again. If you've lost it, set a new value for `GOTENBERG_API_BASIC_AUTH_PASSWORD` on the gotenberg service in the dashboard and deploy, then update your apps.",
    },
    {
      q: "How do my other apps reach it?",
      a: "An app in the same Ployz project and environment calls it over the private network, at `http://<private address>:3000` with the same username and password; the private address is on the gotenberg service's **Settings** in the dashboard. In a variable, write it as `http://${{ gotenberg.PLOYZ_PRIVATE_DOMAIN }}:3000`. Apps in other projects or elsewhere use the public https address.",
    },
    {
      q: "Which formats can it convert?",
      a: "Chromium prints HTML files (with their images, CSS and fonts sent alongside), Markdown and any URL it can open, and can also take screenshots. LibreOffice converts Word, Excel, PowerPoint, OpenDocument, RTF and many more. The PDF routes merge, split, flatten, rotate, encrypt, add watermarks and fill form fields, and convert to PDF/A or PDF/UA. The full list of routes and options is in Gotenberg's documentation.",
    },
    {
      q: "Does it keep my files?",
      a: "No. Each request's files sit in a temporary folder only while it runs, and the service has no volume, so nothing stays on disk after the PDF goes back. A redeploy loses nothing.",
    },
    {
      q: "How long can a conversion take?",
      a: "30 seconds by default; a longer one fails with a 503. Big Office files and heavy pages may need more: add `API_TIMEOUT=90s` to the gotenberg service and deploy. Any Gotenberg command-line flag can be set the same way, as a variable named like the flag in capitals with underscores.",
    },
  ],
  license: "MIT",
  pairsWith: ["paperless-ngx", "reactive-resume", "n8n", "browserless"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 463,
    services: {
      gotenberg: 463,
    },
    diskMb: 0,
  },
};
