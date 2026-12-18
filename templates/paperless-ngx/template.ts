import { variants } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";
import { paperless } from "./paperless-ngx.ts";

export default variants({
  default: "office",
  variants: {
    office: {
      name: "With Office documents (Tika/Gotenberg)",
      description: "Adds Apache Tika and Gotenberg, so Paperless-ngx also takes Word, Excel, PowerPoint, LibreOffice and email files. Asks for 4 GB of memory.",
      spec: paperless({ office: true }),
    },
    basic: {
      name: "Basic",
      description: "PDFs, scans, photos of paper (PNG, JPEG, TIFF, WebP) and plain text with OCR, for a server with 2 GB of memory. No Office documents or emails.",
      spec: paperless({ office: false }),
    },
  },
});

export const meta: TemplateMeta = {
  tags: ["paperless-ngx", "paperless", "documents", "ocr", "scanning", "dms", "postgres"],
  website: "https://docs.paperless-ngx.com",
  repository: "https://github.com/paperless-ngx/paperless-ngx",
  docs: "https://docs.paperless-ngx.com",
  author: "getployz",
  license: "GPL-3.0-only",
  primaryKeyword: "paperless-ngx docker",
  secondaryKeywords: [
    "paperless-ngx docker compose",
    "paperless-ngx docker",
    "paperless-ngx hosting",
    "self host paperless-ngx",
    "deploy paperless-ngx",
    "paperless-ngx tika",
  ],
  title: "Self-host Paperless-ngx with Docker: a searchable archive",
  summary: "Run Paperless-ngx with PostgreSQL on a server you rent. Upload scans and PDFs; OCR reads the text, so you find any letter, bill or receipt by searching.",
  about:
    "Paperless-ngx turns paper into a searchable archive. You upload a scan, a photo of a letter or a PDF, and it reads the text with OCR, makes a searchable PDF copy when the original has no text layer, and suggests tags, a correspondent and a document type that it learns from how you file things. Then you find any bill, contract or receipt by typing a word from it.\n\nThis template runs the same services as Paperless-ngx's official Docker Compose file with Tika: the Paperless-ngx web server and its document workers, PostgreSQL, Valkey as the task broker, and, by default, Apache Tika and Gotenberg so Word, Excel and email files work too. Your documents stay on a volume on your server, and the address is https from the first deploy, which the Paperless mobile apps need.",
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The Basic variant runs in 2 GB of memory. The `media` volume starts at 10 GB; pick a server with more disk for a big archive and grow it.",
  },
  firstSteps: [
    "Open your Paperless-ngx address, shown on the paperless-ngx service in the dashboard, and sign in with the admin username and password you chose when you installed.",
    "Drag a PDF or a scan onto the dashboard page. Paperless-ngx reads its text with OCR in the background, which takes a few seconds per page.",
    "Search for a word from the document in the search bar. Then set up tags, correspondents and document types under **Manage**, and Paperless-ngx starts suggesting them for new uploads.",
  ],
  faqs: [
    {
      q: "Is Paperless-ngx free?",
      a: "Yes. Paperless-ngx is open source under the GPL-3.0 license, with no paid tier and no limit on documents or users. Your hosting provider bills you for the server, and Ployz is free on your own servers.",
    },
    {
      q: "Paperless-ngx or Paperless: what's the difference?",
      a: "Paperless-ngx is the maintained successor. The original Paperless was continued as Paperless-ng, and in 2022 a team of maintainers carried that work on as Paperless-ngx; the older two are no longer developed. Guides that say \"Paperless\" today usually mean Paperless-ngx, and this template runs its official image.",
    },
    {
      q: "How is this different from Paperless-ngx's Docker Compose file?",
      a: "It runs the same services as the official `docker-compose.postgres-tika.yml`: Paperless-ngx, PostgreSQL, a Redis-compatible broker (Valkey), Tika and Gotenberg. The template also generates the secret key and database passwords, creates your admin account from the install form, sets `PAPERLESS_URL` to your https address and gives Paperless-ngx a certificate, so there's no reverse proxy to set up.",
    },
    {
      q: "Should I pick Basic or With Office documents?",
      a: "Pick **With Office documents**, the default, if you'll ever upload Word, Excel, PowerPoint, LibreOffice or `.eml` email files. Apache Tika reads their text and Gotenberg turns them into PDFs for the archive. Pick **Basic** for a server with 2 GB of memory if you only upload PDFs, scans and photos of paper. Paperless-ngx refuses Office files there, and `.eml` emails fail to import, so pick the Office variant for mail. You pick the variant under **Customize** when you add the template.",
    },
    {
      q: "Which languages can OCR read?",
      a: "English, German, French, Italian and Spanish are built in. Set **Document language** when you install, as a Tesseract code such as `deu`, or several joined with `+`, as in `deu+eng`. To change it later, edit `PAPERLESS_OCR_LANGUAGE` on the paperless-ngx service in the dashboard and deploy. For another language, also set `PAPERLESS_OCR_LANGUAGES` to its Tesseract code, such as `nld` or `pol` (several separated by spaces), and Paperless-ngx installs it each time it starts.",
    },
    {
      q: "Does the Paperless mobile app work with it?",
      a: "Yes. The community apps, such as Paperless Mobile and Swift Paperless, sign in to your Paperless-ngx address with your Paperless-ngx username and password and use its REST API to upload and search. There's no Ployz login in front of Paperless-ngx, so they reach it directly over https.",
    },
    {
      q: "Who can sign in?",
      a: "Only the accounts that exist in Paperless-ngx. The template creates the admin from the install form, and sign-up is closed. Add other people under **Administration** → **Users & Groups**, and choose which documents each can see with owners and permissions.",
    },
    {
      q: "Can Paperless-ngx fetch documents from my email?",
      a: "Yes. Add a mail account and a rule under **Mail** in Paperless-ngx, and it checks the mailbox over IMAP every 10 minutes and imports the attachments. Importing the whole email as a PDF needs the Office variant.",
    },
    {
      q: "Where are my documents stored? Can I use S3?",
      a: "Originals and archived PDFs are on the `media` volume, the search index and the learned tagging model on `data`, and everything else, such as tags and the text of each document, in PostgreSQL. Paperless-ngx has no S3 or object storage support, so the paperless-ngx service keeps its volumes and runs on one server. Grow `media` any time in the dashboard under the volume's **Settings** → **Storage limit** → **Grow**.",
    },
    {
      q: "How do I back up Paperless-ngx?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the postgres service's volume and the `media` and `data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Paperless-ngx's own document exporter is a command-line tool and isn't needed for this.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the paperless-ngx service in the dashboard, point its DNS at your server and deploy. `PAPERLESS_URL` follows the service's first custom domain, so after the deploy Paperless-ngx answers on your domain. It accepts only that one address, so the generated address stops working; enter your domain in the mobile apps.",
    },
  ],
  pairsWith: ["paperless-ai", "nextcloud", "immich", "vaultwarden", "gotenberg", "homebox"],
  verified: "2026-12-16",
};
