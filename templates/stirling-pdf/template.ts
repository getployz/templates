import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["stirling-pdf", "pdf", "ocr", "pdf-editor", "document-conversion", "ilovepdf-alternative"],
  website: "https://stirling.com",
  repository: "https://github.com/Stirling-Tools/Stirling-PDF",
  docs: "https://docs.stirlingpdf.com",
  author: "getployz",
  primaryKeyword: "stirling pdf docker",
  secondaryKeywords: [
    "stirling pdf docker",
    "stirling pdf docker compose",
    "stirling pdf hosting",
    "self host stirling pdf",
    "deploy stirling pdf",
    "ilovepdf alternative self hosted",
  ],
  title: "Self-host Stirling PDF with Docker: a private PDF toolkit",
  summary: "Run Stirling PDF on a server you rent: merge, split, compress, OCR, sign and convert PDFs and Office files in your browser, processed on your own server.",
  about:
    "Stirling PDF is a PDF toolkit you open in a browser: merge, split, rotate, compress, redact, sign, add passwords, OCR scanned pages into searchable text, and convert between PDF, Word, Excel, PowerPoint, images and HTML. It does what you'd otherwise upload to iLovePDF, Smallpdf or Adobe Acrobat online, but the tools run on your own server.\n\nThis template runs the standard Stirling PDF image, the one upstream recommends, with LibreOffice, Tesseract and OCRmyPDF built in. It keeps Stirling's own login on, creates the admin account from the username and password you enter when you install, and keeps the settings, users, saved files and OCR languages on a volume.",
  replaces: [
    {
      name: "iLovePDF Premium",
      url: "https://www.ilovepdf.com/pricing",
      price: "$9 a user a month, or $5 a month billed yearly",
    },
    {
      name: "Adobe Acrobat Pro",
      url: "https://www.adobe.com/acrobat/pricing.html",
      price: "US$19.99 a month on an annual plan",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Upstream suggests 4 GB of memory for this image; OCR and Office conversions of big files want more.",
  },
  firstSteps: [
    "Open your Stirling PDF address, shown on the stirling-pdf service in the dashboard. The first start takes about a minute.",
    "Sign in with the admin username and password you entered when you installed, and answer Stirling's analytics question.",
    "Drop two PDFs into the file library, pick **Merge** under **PDF Tools**, and download the result. **OCR / Cleanup scans** makes a scan searchable, and **Convert** turns a Word file into a PDF.",
  ],
  faqs: [
    {
      q: "Is Stirling PDF free to self-host?",
      a: "Yes, for up to 5 user accounts. Stirling PDF is open-core: the PDF tools are MIT-licensed, and Stirling sells Team and Enterprise plans for more seats and features such as SAML single sign-on and auditing. Your hosting provider bills you for the server.",
    },
    {
      q: "Is Stirling PDF safe to use?",
      a: "Self-hosted, your files don't leave your server: they're processed there, and Stirling only sends document content elsewhere if an admin turns on a cloud AI provider, which is off by default. Stirling PDF's core PDF tools are open source, and this template keeps its login on, so only people with an account can use it.",
    },
    {
      q: "Do I need Docker Compose?",
      a: "No. This template runs the same image as Stirling's Docker Compose file, `stirlingtools/stirling-pdf`, with its config folder on a volume and https on its own address. You install and update it from the Ployz dashboard instead of editing a compose file.",
    },
    {
      q: "Who can use my Stirling PDF?",
      a: "Only people with an account. Stirling's login stays on, and the admin account is created on the first start from the username and password you entered when you installed, so nobody else can claim the server. Add people under **Settings** → **Workspace** → **Users** with **Create account directly**.",
    },
    {
      q: "Are my files stored on the server?",
      a: "Files you open are processed on your server. Stirling only sends document content elsewhere if an admin turns on a cloud AI provider, which is off by default. Files you save to **My Files** stay on the volume until you delete them, and only you and the people you share them with can open them.",
    },
    {
      q: "Can it convert Word, Excel and PowerPoint files?",
      a: "Yes. This image includes LibreOffice, so **Convert** turns .docx, .xlsx, .pptx and other Office files into PDF and back. It also converts images, HTML, Markdown and e-books. Only PDF to CBR is missing, because the image has no rar.",
    },
    {
      q: "Which OCR languages are included?",
      a: "English, German, French, Portuguese and Simplified Chinese. An admin adds more in **Settings** → **Server** → **Advanced** → **Download additional tessdata languages**. They're saved on the volume, so they survive redeploys.",
    },
    {
      q: "I forgot the admin password. What now?",
      a: "Another admin can reset it under **Settings** → **Workspace** → **Users**. The password you entered at install only creates the first account, so changing it in the service's variables later does nothing once that account exists.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a custom domain to the stirling-pdf service in the dashboard and deploy. The template sets Stirling's frontend URL from the service's address, so share links and invite emails switch to the new domain on that deploy.",
    },
  ],
  license: "MIT",
  verified: "2026-12-11",
  pairsWith: ["paperless-ngx", "nextcloud"],
};

import { group, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const start = [
  "mkdir -p /configs/tessdata",
  "cp -r --update=none /usr/share/tesseract-ocr/5/tessdata/. /configs/tessdata/",
  "rm -rf /usr/share/tesseract-ocr/5/tessdata",
  "ln -s /configs/tessdata /usr/share/tesseract-ocr/5/tessdata",
  String.raw`export SECURITY_INITIALLOGIN_PASSWORD="$(printf "%s" "$ADMIN_PASSWORD" | sed "s/\${/\\\\\${/g")"`,
  "exec /scripts/init.sh",
].join(" && ");

const app = service("stirling-pdf", {
  image: "stirlingtools/stirling-pdf:3.5.0",
  template: { id: "stirling-pdf", version: 1 },
  replaceEntrypoint: true,
  startCommand: ["tini", "--", "sh", "-c", start],
  healthcheck: { path: "/api/v1/info/status", timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    SECURITY_ENABLELOGIN: "true",
    SECURITY_INITIALLOGIN_USERNAME: inputRef("ADMIN_USERNAME"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    STORAGE_LOCAL_BASEPATH: "/configs/storage",
    SYSTEM_FRONTENDURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "stirling-pdf",
  version: 1,
  appVersion: "3.5",
  name: "Stirling PDF",
  description: "Private PDF toolkit in your browser: merge, split, OCR, sign and convert PDFs and Office files.",
  category: "productivity",
  icon: "stirling-pdf",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "The Stirling PDF account created on the first start, with full admin rights. An email address works too.",
      required: true,
      default: "admin",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to Stirling PDF with it. Use 12 to 72 characters; Stirling won't start with a longer one. You can change it in Stirling PDF later.",
    }),
  ],
  services: [app],
  volumes: [volume("stirling-pdf-data", [{ service: "stirling-pdf", path: "/configs" }], { sizeGb: 5 })],
  groups: [group("Stirling PDF", ["stirling-pdf"])],
});
