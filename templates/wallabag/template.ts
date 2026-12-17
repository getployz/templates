import { group, input, inputRef, postgres, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "wallabag" });

const setup = [
  "set -e",
  "cd /var/www/wallabag",
  "envsubst < /etc/wallabag/parameters.template.yml > app/config/parameters.yml",
  `installed=$(psql -v ON_ERROR_STOP=1 -tAc "select to_regclass('wallabag_user') is not null")`,
  `if [ "$installed" != t ]; then php bin/console wallabag:install --env=prod --no-interaction; php bin/console fos:user:change-password --env=prod -- wallabag "$WALLABAG_ADMIN_PASSWORD"; fi`,
  "php bin/console doctrine:migrations:migrate --env=prod --no-interaction",
].join("; ");

const app = service("wallabag", {
  image: "wallabag/wallabag:2.6",
  template: { id: "wallabag", version },
  healthcheck: { path: "/api/info", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  preDeployCommand: setup,
  env: {
    SYMFONY__ENV__DOMAIN_NAME: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SYMFONY__ENV__SECRET: secret(40),
    SYMFONY__ENV__DATABASE_DRIVER: "pdo_pgsql",
    SYMFONY__ENV__DATABASE_HOST: db.env.PGHOST,
    SYMFONY__ENV__DATABASE_PORT: db.env.PGPORT,
    SYMFONY__ENV__DATABASE_NAME: db.env.PGDATABASE,
    SYMFONY__ENV__DATABASE_USER: db.env.PGUSER,
    SYMFONY__ENV__DATABASE_PASSWORD: db.env.PGPASSWORD,
    PGHOST: db.env.PGHOST,
    PGPORT: db.env.PGPORT,
    PGDATABASE: db.env.PGDATABASE,
    PGUSER: db.env.PGUSER,
    PGPASSWORD: db.env.PGPASSWORD,
    WALLABAG_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "wallabag",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.6",
  name: "wallabag",
  description: "A read-it-later app that saves web articles as clean, readable copies to read later in the browser, the mobile apps or on an e-reader, on PostgreSQL.",
  category: "productivity",
  icon: "wallabag",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters, any letters, numbers or symbols. You sign in to wallabag as wallabag with this password, so save it in your password manager.",
      minLength: 12,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("wallabag-images", [{ service: "wallabag", path: "/var/www/wallabag/web/assets/images" }], { sizeGb: 5 }), ...db.volumes],
  groups: [group("wallabag", ["wallabag", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["wallabag", "read later", "read it later", "pocket alternative", "instapaper alternative", "article saver", "e-reader"],
  website: "https://wallabag.org",
  repository: "https://github.com/wallabag/wallabag",
  docs: "https://doc.wallabag.org",
  author: "getployz",
  primaryKeyword: "wallabag docker",
  secondaryKeywords: [
    "self host wallabag",
    "wallabag self hosted",
    "wallabag docker compose",
    "pocket alternative",
    "self hosted read it later",
    "instapaper alternative",
  ],
  title: "Self-host wallabag with Docker, a read-it-later app for clean article copies",
  summary: "Run wallabag on a server you rent: save articles from the web as clean, readable copies, then read them in the browser, the mobile apps or on an e-reader.",
  about:
    "wallabag saves web articles so you can read them later, without the ads, menus and pop-ups around them. Send it a link and it fetches the page, keeps the article text and images, and estimates the reading time. Read in the browser or in the Android and iOS apps, which also work offline, tag and annotate what you read, and send articles to an e-reader as EPUB or PDF. Browser extensions save the page you're on in one click, and it imports from Pocket, Instapaper, Pinboard, Omnivore and browser bookmarks.\n\nThis template runs wallabag's official image on PostgreSQL. It sets up the database and the admin account on the first deploy, with a password you choose at install, and runs wallabag's migrations on every deploy after that.",
  replaces: [
    {
      name: "Instapaper Premium",
      url: "https://www.instapaper.com/premium",
      price: "$5.99 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and runs wallabag with room for other apps. wallabag and PostgreSQL use about 300 MB of memory together.",
  },
  firstSteps: [
    "Open your wallabag address, shown on the wallabag service in the dashboard, once the deploy finishes.",
    "Sign in as `wallabag` with the admin password you chose at install. wallabag opens on its **Quickstart** page. Under **Config** → **User information** in the menu under the account icon, set your own name and email.",
    "Choose **add** (the **+** at the top), paste the address of an article and press Enter. wallabag saves a clean copy with its reading time under **Unread**; open it to read, tag or annotate it.",
    "Install the wallabag browser extension or the Android or iOS app. Create a client under **API clients management** → **Create a new client** in the account menu, then sign in to the app with your address, the client ID and secret, and your wallabag username and password.",
  ],
  faqs: [
    {
      q: "Is self-hosted wallabag free?",
      a: "Yes. wallabag is open source under the MIT license, with no limit on articles or users when you host it. You pay only your hosting provider. The wallabag team also sells hosted accounts at wallabag.it.",
    },
    {
      q: "What's the wallabag login?",
      a: "The username is `wallabag`, with the admin password you chose at install. The template sets it on the first deploy only, so after that change it in wallabag under **Config** → **Password**; editing `WALLABAG_ADMIN_PASSWORD` on the service later does nothing. wallabag keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add more users?",
      a: "Sign in as the admin, open **Users management** in the menu under the account icon, and choose **Create a new user**. Public sign-up is off. To let anyone with the address make an account, set `SYMFONY__ENV__FOSUSER_REGISTRATION` to `true` and `SYMFONY__ENV__FOSUSER_CONFIRMATION` to `false` on the wallabag service and deploy.",
    },
    {
      q: "Does wallabag keep the images of an article?",
      a: "Not by default: an article shows its images from the original site. To keep a copy, set **Download images locally** to `1` under **Internal Settings** → **Misc** and choose **Apply**. wallabag then saves each new article's images on the `wallabag-images` volume.",
    },
    {
      q: "Why does Forgot your password show an error?",
      a: "The template doesn't set up email, so **Reset password** ends on a 500 error page that says wallabag couldn't connect to a mail server, and wallabag can't send two-factor codes by email. It doesn't write reset links to its logs. Keep your password in a password manager, and use an authenticator app, not email, for two-factor sign-in. To send mail, set `SYMFONY__ENV__MAILER_DSN` (an SMTP URL such as `smtp://user:pass@smtp.example.com:587`, as a Sealed variable) and `SYMFONY__ENV__FROM_EMAIL` on the wallabag service and deploy.",
    },
    {
      q: "Can I import from Pocket, Instapaper or my browser?",
      a: "Yes. Choose **Import** in the menu under the account icon and pick Pocket, Instapaper, Pinboard, Omnivore, Readability, Delicious, Firefox or Chrome bookmarks, or another wallabag. The template imports while you wait, which suits a few thousand articles; wallabag fetches each article as it imports it.",
    },
    {
      q: "Can I read wallabag articles on my Kobo or Kindle?",
      a: "Yes. Every article, and every list such as **Unread** or a tag, has an export menu for EPUB, PDF, MOBI, CSV, JSON and plain text. Apps such as KOReader on Kobo and Kindle sync with wallabag directly, using a client from **API clients management**.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the wallabag service in the dashboard and point its DNS at your server. `SYMFONY__ENV__DOMAIN_NAME` follows the first domain on the service, so links and the apps use it after you deploy.",
    },
    {
      q: "How do I back up wallabag?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up both volumes (`wallabag-postgres-data` and `wallabag-images`) to it, hourly when they change: see [Back up volumes](/docs/services/backups). Articles, tags and annotations are in PostgreSQL; the images volume holds only downloaded images. Each list's export menu also downloads your articles.",
    },
  ],
  pairsWith: ["karakeep", "linkwarden", "n8n"],
  license: "MIT",
  verified: "2026-12-17",
};
