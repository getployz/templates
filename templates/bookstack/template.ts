import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["bookstack", "wiki", "documentation", "knowledge-base", "confluence-alternative", "mysql"],
  website: "https://www.bookstackapp.com",
  repository: "https://codeberg.org/bookstack/bookstack",
  docs: "https://www.bookstackapp.com/docs/",
  author: "getployz",
  primaryKeyword: "bookstack docker",
  secondaryKeywords: [
    "self host bookstack",
    "bookstack docker compose",
    "bookstack hosting",
    "deploy bookstack",
    "self-hosted wiki",
    "confluence alternative self hosted",
  ],
  title: "Self-host BookStack with Docker, a simple documentation wiki",
  summary: "Run BookStack on MySQL and S3 storage on a server you rent: a wiki for your team's docs, organised into shelves, books and pages, with no per-user bill.",
  about:
    "BookStack is an open-source wiki for documentation. It organises everything the way a library does: shelves hold books, books hold chapters, and chapters hold pages. Pages are written in a WYSIWYG editor or in Markdown, with images, diagrams drawn in diagrams.net, attachments, revisions, tags and full-text search. Roles and permissions go down to a single page, so one BookStack can hold an internal handbook, customer docs and a private notebook side by side.\n\nIt suits a team that wants its runbooks, onboarding guides and how-tos in one place it owns, without learning a complex tool. This template runs BookStack on MySQL, with uploaded images and attachments in an S3 store, so the BookStack service keeps nothing on disk. You choose the admin email and password when you install, so the well-known default login never works on your instance.",
  replaces: [
    {
      name: "Confluence Standard",
      url: "https://www.atlassian.com/software/confluence/pricing",
      price: "$5.78 per user a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. BookStack and MySQL together use well under 1 GB for a small team.",
  },
  firstSteps: [
    "Open your BookStack address, shown on the bookstack service in the dashboard, once the deploy finishes.",
    "Sign in with the admin email and password you chose at install. To change them later, open the menu under your name in the top right and choose **My Account**: the email is under **Profile Details** and the password under **Access & Security**.",
    "Choose **Shelves** → **New Shelf**, name it and choose **Save Shelf**. On the shelf, choose **New Book**, name it and choose **Save Book**.",
    "In the book, choose **New Page**. Write a title and some text, choose **Insert/Edit Image** in the editor toolbar, then **Upload Image**, pick the image and choose **Select Image**. Choose **Save Page**.",
    "Add your team under **Settings** → **Users** → **Add New User**. BookStack has no mail server set up, so give each person their password yourself.",
  ],
  faqs: [
    {
      q: "Is self-hosted BookStack free?",
      a: "Yes. BookStack is open source under the MIT license, with no paid edition and no limit on users or pages. You pay your hosting provider for the server.",
    },
    {
      q: "What is the default BookStack login?",
      a: "A fresh BookStack starts with `admin@admin.com` and the password `password`, and it doesn't make you change them. This template replaces that account with the email and password you enter at install before BookStack takes its first request, so the default login never works on your instance. Change your email or password later under **My Account**; the install values are only used once.",
    },
    {
      q: "Who can open my BookStack?",
      a: "Only people with a BookStack account. Anyone with the address sees the sign-in page, and the admin adds everyone else under **Settings** → **Users**. Public sign-up and public (guest) reading are off unless you turn them on under **Settings** → **Registration** and **Settings** → **Features & Security**. BookStack keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Where does BookStack keep my pages and images?",
      a: "Pages, books, users and revisions are in the MySQL service. Uploaded images, drawings and attachments go to the S3 store in the template, so the bookstack service keeps nothing on disk. The template generates `APP_KEY`, which encrypts sessions and saved secrets; keep it.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "BookStack links each image in a page straight to its file in S3, so the browser loads images from the store's own address. Only the `uploads/images` folder of the `bookstack` bucket is readable without a key, as it is on a standard BookStack install, where images are public files too. Attachments are private: BookStack checks the reader's permissions and fetches them from S3 itself. To make image URLs hard to guess, turn on **Enable higher security image uploads** under **Settings** → **Features & Security**.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email: `MAIL_HOST` points at the bookstack service itself, where no mail server listens, so nothing leaves your server. BookStack can't send invitations, password resets or notifications, and **Forgot Password?** shows an error. Add users with a password you set and hand it over yourself. To send mail, set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable), `MAIL_ENCRYPTION` and `MAIL_FROM` on the bookstack service and deploy: see BookStack's [email settings](https://www.bookstackapp.com/docs/admin/email-webhooks/).",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the bookstack service in the dashboard and point its DNS at your server. `APP_URL` follows the first domain on the bookstack service, so links and the sign-in page move with it when you deploy. Links between pages that you wrote with the old address keep it, so add the domain before you write much.",
    },
    {
      q: "How do I back up BookStack?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes of the mysql and s3 services to it, hourly when they change: see [Back up volumes](/docs/services/backups). The mysql volume has your pages and accounts and the s3 volume has images and attachments; restore both together. Each book can also be exported as HTML, PDF, Markdown or plain text from its **Export** menu.",
    },
    {
      q: "How is this different from BookStack's Docker setups?",
      a: "BookStack has no official image. This template runs `solidnerd/bookstack`, a community image the BookStack docs list, because it publishes a tag per BookStack release line (`26.12`) that picks up patch releases, and it upgrades the database on every start. It's set up from environment variables only, with sessions and cache in MySQL and files in S3 instead of a `/config` volume.",
    },
  ],
  pairsWith: ["n8n", "vaultwarden", "gitea"],
  license: "MIT",
  verified: "2026-12-16",
};

import { group, input, inputRef, mysql, ref, seaweedfs, secret, service, template } from "../../src/helpers.ts";

const version = 1;

const db = mysql("mysql", { database: "bookstack" });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "bookstack", public: true, publicRead: ["bookstack/uploads/images/*"] });

const setAdmin = [
  "set -e",
  "php artisan migrate --force",
  'php artisan bookstack:create-admin --initial --email="$ADMIN_EMAIL" --name Admin --password="$ADMIN_PASSWORD" || [ $? -eq 2 ]',
].join("\n");

const app = service("bookstack", {
  image: "solidnerd/bookstack:26.12",
  template: { id: "bookstack", version },
  preDeployCommand: setAdmin,
  preDeployTimeout: 300,
  healthcheck: { path: "/status", timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    PORT: "8080",
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APP_KEY: secret(32, "a-zA-Z0-9"),
    DB_HOST: db.env.MYSQLHOST,
    DB_PORT: db.env.MYSQLPORT,
    DB_DATABASE: db.env.MYSQLDATABASE,
    DB_USERNAME: db.env.MYSQLUSER,
    DB_PASSWORD: db.env.MYSQLPASSWORD,
    CACHE_DRIVER: "database",
    SESSION_DRIVER: "database",
    MAIL_HOST: "localhost",
    STORAGE_TYPE: "s3",
    STORAGE_S3_KEY: s3.env.S3_ACCESS_KEY_ID,
    STORAGE_S3_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
    STORAGE_S3_BUCKET: "bookstack",
    STORAGE_S3_REGION: s3.env.S3_REGION,
    STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    STORAGE_URL: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/bookstack`,
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "bookstack",
  version,
  requires: [],
  appVersion: "26.12",
  name: "BookStack",
  description: "A simple wiki for team documentation, organised into shelves, books, chapters and pages, on MySQL and S3 storage.",
  category: "productivity",
  icon: "bookstack",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to BookStack with this email. Put your own, not admin@admin.com.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters. Only used to set up the admin account; change it later in BookStack.",
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("BookStack", ["bookstack", "mysql", "s3"])],
});
