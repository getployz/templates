import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "6.2.0";

const app = service("wallos", {
  image: `bellamy/wallos:${VERSION}`,
  template: { id: "wallos", version },
  healthcheck: { path: "/health.php", port: 80, timeoutSeconds: 120 },
  public: { port: 80 },
  env: {
    TZ: "UTC",
  },
});

export default template({
  id: "wallos",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Wallos",
  description: "A personal subscription tracker: list what you pay for, see what it costs each month, and get reminded before each renewal.",
  category: "productivity",
  icon: "wallos",
  services: [app],
  volumes: [
    volume("db", [{ service: "wallos", path: "/var/www/html/db" }], { sizeGb: 1 }),
    volume("logos", [{ service: "wallos", path: "/var/www/html/images/uploads/logos" }], { sizeGb: 1 }),
  ],
  groups: [group("Wallos", ["wallos"])],
});

export const meta: TemplateMeta = {
  tags: ["wallos", "subscription tracker", "subscriptions", "budget", "personal finance", "recurring payments"],
  website: "https://wallosapp.com",
  repository: "https://github.com/ellite/Wallos",
  docs: "https://github.com/ellite/Wallos#readme",
  author: "getployz",
  primaryKeyword: "wallos self hosted",
  secondaryKeywords: [
    "wallos docker",
    "self host wallos",
    "self hosted subscription tracker",
    "subscription manager open source",
    "track recurring payments",
    "rocket money alternative",
  ],
  title: "Self-host Wallos, the open-source subscription tracker",
  summary: "Run Wallos on a server you rent: track every subscription you pay for, see your monthly cost, and get a reminder before each renewal.",
  about:
    "Wallos keeps track of what you pay for again and again: streaming, software, phone plans, gym memberships, domains and insurance. Add each subscription with its price, currency, billing cycle and next payment date, and Wallos shows what they cost together each month and year, what's due next, and how your spending splits by category, payment method and household member. A calendar lays out every upcoming payment, statistics chart your spending over time, and a monthly budget warns you when you go over.\n\nBefore a payment is due, Wallos can remind you by email, Discord, Telegram, ntfy, Gotify, Pushover or a webhook, and it can convert every price into your main currency with a free Fixer API key. It suits anyone who has lost count of their subscriptions and wants the list on their own server rather than in a budgeting app that reads their bank account. This template runs Wallos's official image, a single PHP app with its SQLite database and uploaded logos on small volumes.",
  replaces: [
    { name: "Rocket Money Premium", url: "https://www.rocketmoney.com/pricing", price: "$7 to $14 a month" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026. Wallos uses about 25 MB of memory at rest, so it fits beside other apps on a server you already have.",
  },
  firstSteps: [
    "Open your Wallos address, shown on the wallos service in the Ployz dashboard, once the deploy finishes.",
    "Wallos opens on its registration form. Pick a username, your email, a password, your main currency and language, and choose **Register**: the first account is the admin, so do it right after the deploy. Then sign in.",
    "Choose **Add first subscription**, enter its name, price, billing cycle and next payment date, and choose **Save**. Upload a logo, or let Wallos find one by name with the search button.",
    "Open **Settings** from the menu under your name: add the people who share the bills under **Household**, set up **Notifications** for reminders before each payment, and add a **Fixer API Key** to convert other currencies into your main one.",
  ],
  faqs: [
    {
      q: "Is self-hosted Wallos free?",
      a: "Yes. Wallos is open source under the GPL-3.0 license, with no paid edition and no limits. You pay your hosting provider for the server. The optional Fixer API key for exchange rates is free for Wallos's use.",
    },
    {
      q: "Who can sign in?",
      a: "Wallos keeps its own accounts, so there's no Ployz login in front of it. The first person to register becomes the admin, and registration closes after that. The admin adds more accounts under **Admin** → **Create User**, or turns on **Enable user registrations** under **Admin** → **Registrations**, with a **Maximum number of users** if you like. To share one list of subscriptions with your family, add them as household members under **Settings** → **Household** instead; they don't need accounts.",
    },
    {
      q: "How do payment reminders work?",
      a: "Under **Settings** → **Notifications**, set up one or more channels (email, Discord, Gotify, Pushover, Telegram, Mattermost, ntfy, a webhook and more), choose how many days before a payment to be told, and turn on **Enable Notifications for this subscription** on each subscription you want reminders for. Wallos checks once a day at 09:00 in the service's time zone and sends what's due.",
    },
    {
      q: "Does Wallos send email?",
      a: "Only once you give it a mail server. Without one there's no **Forgot password** link on the sign-in page and Wallos has no admin password reset, so keep your password in a password manager; the admin can only delete an account under **Admin** → **User Management** and create it again. Reminders then go only to the other channels you set up. To send mail, fill in **Admin** → **SMTP Settings**, choose **Test**, then **Save**, and set **Server URL** under **Admin** → **Registrations** to your Wallos address; **Forgot password** appears once both are set. Wallos keeps them in its database, so they survive redeploys.",
    },
    {
      q: "Why does the template set TZ, and how do I change it?",
      a: "Wallos's daily jobs, such as moving next payment dates forward and sending reminders, run at set hours in the container's time zone. The template sets `TZ` to `UTC`; change the `TZ` variable on the wallos service to your own zone, such as `Europe/Berlin` or `America/New_York`, and deploy, so reminders arrive in your morning.",
    },
    {
      q: "Can I convert prices into one currency?",
      a: "Yes. Get a free API key from [Fixer](https://fixer.io), add it under **Settings** → **Fixer API Key**, and Wallos fetches exchange rates every day and shows totals in your main currency. Add the currencies you pay in under **Settings** → **Currencies**.",
    },
    {
      q: "Can people sign in with single sign-on?",
      a: "Yes. Wallos speaks OIDC: fill in **Admin** → **OIDC Settings** with your provider's client ID, secret and URLs, using `https://<your Wallos address>/index.php` as the redirect URL, and turn on **Create user automatically** if new people should get an account on their first sign-in. It works with Pocket ID, Authentik, Keycloak and other OIDC providers.",
    },
    {
      q: "Is there a mobile app?",
      a: "Wallos works in a phone's browser and can be added to the home screen. There's also an official Android app on Google Play that connects to your Wallos address, and an API with keys under **Profile** for your own scripts.",
    },
    {
      q: "Where is my data stored?",
      a: "Wallos keeps everything in one SQLite database on the `wallos-db` volume, and the logos and avatars you upload on the `wallos-logos` volume, 1 GB each to start. Grow either under the volume's **Settings** → **Storage limit** → **Grow** in the dashboard. Because SQLite and the volumes live on one server, Wallos runs as a single replica.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the wallos service in the dashboard and point its DNS at your server. Wallos works on whatever address you open it at; if you use email verification or OIDC, also set **Server URL** under **Admin** → **Registrations** and the OIDC redirect URL to the new address.",
    },
    {
      q: "How is this different from Wallos's Docker Compose?",
      a: "It runs the same official `bellamy/wallos` image with the same two folders, the database and the logos, on volumes. The image is pinned to a full release such as 6.2.0, because Wallos publishes no major or minor tags; a template update moves it forward. Ployz adds the https address, health checks and deploys from the dashboard, so there's no reverse proxy or port mapping to set up.",
    },
    {
      q: "How do I back up Wallos?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `wallos-db` and `wallos-logos` volumes: see [Back up volumes](/docs/services/backups). Wallos can also make its own backup under **Admin** → **Backup and Restore**, a zip you download and later restore there or on a fresh install's registration page.",
    },
  ],
  pairsWith: ["firefly-iii", "actual", "ghostfolio", "sure"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 23,
    services: {
      wallos: 23,
    },
    diskMb: 1,
  },
};
