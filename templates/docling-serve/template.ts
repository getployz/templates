import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("docling-serve", {
  image: "ghcr.io/docling-project/docling-serve-cpu:v1.43.0",
  template: { id: "docling-serve", version },
  healthcheck: { path: "/ready", port: 5001, timeoutSeconds: 300 },
  public: { port: 5001 },
  env: {
    DOCLING_SERVE_API_KEY: inputRef("API_KEY"),
    DOCLING_SERVE_ENABLE_UI: "true",
  },
});

export default template({
  id: "docling-serve",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.43",
  name: "Docling Serve",
  description: "An API that turns PDFs, Office files, HTML and images into Markdown, JSON and chunks for RAG, with layout, table and OCR models running on the CPU, behind an API key.",
  category: "ai",
  icon: "docling-serve",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "At least 16 characters. Your apps send it in the X-Api-Key header, and the web UI asks for it, so save it in your password manager.",
      minLength: 16,
    }),
  ],
  services: [app],
  groups: [group("Docling Serve", ["docling-serve"])],
});

export const meta: TemplateMeta = {
  tags: ["docling", "docling-serve", "pdf-to-markdown", "document-parsing", "ocr", "rag", "chunking", "api"],
  website: "https://docling-project.github.io/docling/",
  repository: "https://github.com/docling-project/docling-serve",
  docs: "https://github.com/docling-project/docling-serve/tree/main/docs",
  author: "getployz",
  primaryKeyword: "docling serve self hosted",
  secondaryKeywords: [
    "docling docker",
    "docling api",
    "self host docling",
    "pdf to markdown api",
    "document parsing api for rag",
  ],
  title: "Self-host Docling Serve: a PDF and document to Markdown API",
  summary: "Run Docling Serve on a server you rent: one API call turns a PDF, Word, PowerPoint, HTML page or image into Markdown, JSON or RAG chunks, behind an API key.",
  about:
    "Docling is IBM Research's open source document converter, now hosted by the LF AI & Data Foundation, and Docling Serve is its HTTP API. Send it a PDF, Word, PowerPoint or Excel file, an HTML page, an image or a URL, and it reads the page layout, reading order, tables, formulas and pictures with its own models, runs OCR on scanned pages, and returns Markdown, HTML, plain text or a structured DoclingDocument JSON. It can also split a document into chunks sized for embedding. Open WebUI can use it as its document parser, Dify through the Docling Remote plugin and n8n through an HTTP Request node, and there's a web UI for trying conversions by hand.\n\nThis template runs the CPU build of the official image, which ships with Docling's layout, table and OCR models, so it needs no GPU and downloads nothing at start. Every API request needs the key you choose at install. Results are kept only until shortly after they're fetched, so the service has no volume.",
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The image is about 7 GB, and a conversion runs on the CPU, so more cores convert faster.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the docling-serve service in the dashboard. It opens Docling's web UI. The first start loads the models, so it can take a minute or two.",
    "Choose **Set API key** at the top right, enter the API key you chose at install and choose **Save**. The UI keeps it for this browser tab only.",
    "Drop a PDF or Office file on the page, or switch to **URL** and paste a link, then choose **Convert**. The **Document** tab shows each heading, paragraph, table and picture Docling found on the pages, and the **Markdown** and **JSON** buttons download the result.",
    "Call it from your app or a terminal: `curl -H \"X-Api-Key: <your key>\" -F files=@report.pdf https://<your address>/v1/convert/file`. The API reference is at `/docs` on the same address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Docling Serve free?",
      a: "Yes. Docling and Docling Serve are open source under the MIT license, with no paid edition or page limits. You pay your hosting provider for the server.",
    },
    {
      q: "Who can use my Docling Serve?",
      a: "Only someone with the API key: every conversion request answers 401 without it. The health checks, the API reference at `/docs`, the web UI's page itself and Prometheus metrics at `/metrics` need no key. Docling Serve has its own key because apps call it, so there's no Ployz login in front of it. Anyone with the key can make your server fetch any URL, including addresses on your Servers' private network, so keep it as secret as any other password.",
    },
    {
      q: "Where do I find the API key?",
      a: "It's the key you typed at install; Ployz seals it, so the dashboard can't show it again. If you've lost it, set a new value for `DOCLING_SERVE_API_KEY` on the docling-serve service in the dashboard and deploy, then update your apps.",
    },
    {
      q: "How do I use it from Open WebUI, Dify or n8n?",
      a: "Point the app at the docling-serve service with the API key. An app in the same Ployz project and environment calls it over the private network at `http://<private address>:5001`; the private address is on the docling-serve service's **Settings** in the dashboard, and in a variable you write it as `http://${{ docling-serve.PLOYZ_PRIVATE_DOMAIN }}:5001`. In Open WebUI, choose **Admin Panel** → **Settings** → **Documents**, set **Content Extraction Engine** to **Docling**, enter that URL and put the key in its API key field. In Dify, install the **Docling Remote** plugin from **Plugins** → **Marketplace** and give it the same URL and key. Apps elsewhere use the public https address.",
    },
    {
      q: "How long does a conversion take?",
      a: "About 4 seconds a page on a 2 vCPU server, with OCR on, and longer for dense scanned pages. The `/v1/convert/file` and `/v1/convert/source` routes wait up to 120 seconds for an answer; for longer documents use the `/async` routes and poll the task, or add `DOCLING_SERVE_MAX_SYNC_WAIT=600` to the service and deploy.",
    },
    {
      q: "Does it keep my documents?",
      a: "Not on disk. Uploads and results live only in the container's memory and temporary files: a result is removed 5 minutes after it's fetched, and one that's never fetched stays until the service restarts. The service has no volume, so a redeploy clears everything.",
    },
    {
      q: "Can it use a GPU or a vision model?",
      a: "This template runs the CPU image. Models that call out to an API, such as a hosted vision model for the VLM pipeline or picture descriptions, are off unless you set `DOCLING_SERVE_ENABLE_REMOTE_SERVICES=true`; every setting is a `DOCLING_SERVE_` variable listed in Docling Serve's configuration docs.",
    },
  ],
  license: "MIT",
  pairsWith: ["open-webui", "dify", "n8n", "label-studio"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1683,
    services: {
      "docling-serve": 1683,
    },
    diskMb: 0,
  },
};
