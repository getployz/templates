import { group, postgres, redis, ref, seaweedfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["hi-events", "event ticketing", "ticket sales", "event management", "check-in", "eventbrite-alternative", "postgres", "redis"],
  website: "https://hi.events",
  repository: "https://github.com/HiEventsDev/hi.events",
  docs: "https://hi.events/docs",
  author: "getployz",
  primaryKeyword: "hi.events docker",
  secondaryKeywords: [
    "self host hi.events",
    "hi.events docker compose",
    "self hosted event ticketing",
    "open source ticketing platform",
    "eventbrite alternative self hosted",
    "self hosted ticket sales",
  ],
  title: "Self-host Hi.Events with Docker, open-source event ticketing",
  summary: "Run Hi.Events on PostgreSQL, Redis and S3 storage on a server you rent: sell tickets, run check-in and keep your attendee list, with no fee per ticket.",
  about:
    "Hi.Events is an open-source ticketing and event management platform, in the spirit of Eventbrite and Tito. You create an event, design its page, add tickets with prices, capacity and sale dates, and share the link: buyers check out on your own domain and get tickets with QR codes. On the day, your team checks people in from a phone with the check-in lists. Promo codes, custom questions at checkout, waitlists, recurring events, affiliates, messages to attendees, webhooks, embeddable widgets and reports are built in, with card payments through your own Stripe account.\n\nIt suits venues, promoters, meetups, workshops and conferences that would rather not pay a platform a cut of every ticket or hand it their attendee list. This template runs Hi.Events' official all-in-one image (web app, API, queue worker and scheduler in one service) on PostgreSQL, with Redis for its job queue and cache and an S3 store for event images and exports, so the app service keeps nothing on disk. You sign up as the first organizer on the install's own sign-up page.",
  replaces: [
    {
      name: "Eventbrite",
      url: "https://www.eventbrite.com/organizer/pricing/",
      price: "3.7% plus $1.79 per paid ticket, plus 2.9% payment processing, in the US",
    },
    {
      name: "Tito",
      url: "https://ti.to/pricing",
      price: "3% per paid ticket, plus payment processing",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Hi.Events, PostgreSQL, Redis and the S3 store use about 700 MB of memory together.",
  },
  firstSteps: [
    "Open your Hi.Events address, shown on the hi-events service in the dashboard, once the deploy finishes. The first start sets up the database, which takes about a minute.",
    "Choose **Sign up**, enter your name, email and a password, and choose **Register**. Hi.Events then asks for your organizer, the brand your events are sold under: enter its name, a contact email, your currency and timezone, and choose **Continue to event creation**.",
    "Pick a category, name your first event, set its start date and time, and choose **Continue Setup**. The event opens on its **Dashboard**.",
    "Choose **Add tickets**, name the ticket, pick **Paid** with a price or **Free**, set how many are available and choose **Create Product**.",
    "Click the **Draft - Click to Publish** badge at the top and confirm **Publish Event**, then open **Preview Event page**. Get a ticket there as a guest: the order page lists each guest, and the ticket icon next to a guest opens the ticket with its QR code.",
    "Back in the event, **Attendees** lists the buyer. Under **Check-In Lists**, choose **Open Check-In** on the default list, on a phone at the door, to scan tickets or check people in by name.",
  ],
  faqs: [
    {
      q: "Is self-hosted Hi.Events free?",
      a: "Yes, for selling tickets. Hi.Events is open source under the AGPL-3.0, with no fee per ticket and no limit on events or attendees. You pay your hosting provider for the server and Stripe its card fees. Two conditions come with it: the \"Powered by Hi.Events\" footer must stay on every page and email unless you buy a white-label licence, and reserved seating, the box office and enterprise single sign-on are under Hi.Events' Enterprise Licence, so using them for real events needs a paid licence from Hi.Events.",
    },
    {
      q: "Who can sign up to my Hi.Events?",
      a: "Anyone with the address, until you turn sign-up off. Each sign-up creates a separate account with its own organizers and events, as on Hi.Events' own cloud, so after you've registered, set `APP_DISABLE_REGISTRATION` to `true` on the hi-events service and deploy. Invite your team under **Settings** → **Team**; invitations are sent by email, so set up email first. Ticket buyers never need an account. Hi.Events keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Does Hi.Events email tickets?",
      a: "Not with this template until you set up email: `MAIL_MAILER` is `array`, which drops every message, so order confirmations, tickets, attendee messages and password resets aren't sent, and no reset link lands in the logs. Buyers still get their ticket and QR code on the order confirmation page. To send mail, set `MAIL_MAILER` to `smtp` on the hi-events service and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable), `MAIL_ENCRYPTION` (`tls` or `ssl`), `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME`, then deploy.",
    },
    {
      q: "How do I take card payments?",
      a: "Hi.Events takes payments through Stripe. Without Stripe keys you can sell free tickets and offer offline payment, such as bank transfer or paying at the door, under the event's **Event Settings** → **Payment & Invoicing**. To take cards, set `STRIPE_PUBLIC_KEY` and `VITE_STRIPE_PUBLISHABLE_KEY` to your Stripe publishable key, and `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` as Sealed variables, on the hi-events service and deploy. Point a Stripe webhook at `https://<your address>/api/public/webhooks/stripe` for the payment events listed in Hi.Events' docs.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Event cover images and organizer logos are shown straight from the S3 store's public `hievents-public` bucket, and some exports, such as answers to your checkout questions, download through short-lived signed links to the private `hievents-private` bucket, so both have to work from outside your Servers. Only `hievents-public` can be read without a key; everything else needs the store's generated keys or a signed link.",
    },
    {
      q: "Where does Hi.Events keep my data?",
      a: "Accounts, events, orders, attendees and settings are in the postgres service. Images and exports are in the s3 service, and Redis holds the job queue and cache. The hi-events service keeps nothing on disk. The template generates `APP_KEY`, which encrypts saved secrets, and `JWT_SECRET`, which signs sign-in sessions; keep both.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the hi-events service in the dashboard and point its DNS at your server. The web address, API address and links in emails follow the first domain on the service, so they move with it on the next deploy. Ticket links already sent keep the old address, so add the domain before you sell many tickets.",
    },
    {
      q: "How do I update Hi.Events?",
      a: "Hi.Events publishes only full release tags, so this template pins one release, 2.2.0, and moves to newer releases as the template is updated. Each start runs Hi.Events' database migrations.",
    },
    {
      q: "How do I back up Hi.Events?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes of the postgres and s3 services to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together. Hi.Events can also export attendees and orders as Excel files from each event.",
    },
  ],
  pairsWith: ["listmonk", "umami", "n8n"],
  license: "AGPL-3.0-only",
  licenseNote: "The AGPL-3.0 covers Hi.Events with an added term that keeps the \"Powered by Hi.Events\" footer, and the reserved seating, box office and enterprise single sign-on code is under Hi.Events' own Enterprise Licence, free to run but paid to use for real events.",
  verified: "2026-12-18",
};

const version = 1;

const db = postgres("postgres", { database: "hievents" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "hievents-public,hievents-private", public: true, publicRead: ["hievents-public/*"] });
const s3Public = `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`;

/** The sign-in page is rendered by the web app's server, which calls the API for it, so a 200 means both answer. */
const ready = "curl -fsS -o /dev/null http://127.0.0.1/api/public/instance && curl -fsS -o /dev/null http://127.0.0.1/auth/login";

/** The image's supervisord reads VITE_STRIPE_PUBLISHABLE_KEY and refuses to start while it's unset, so it defaults to empty until Stripe is set up. */
const start = 'export VITE_STRIPE_PUBLISHABLE_KEY="${VITE_STRIPE_PUBLISHABLE_KEY:-}" && exec /startup.sh';

const app = service("hi-events", {
  image: "daveearley/hi.events-all-in-one:v2.2.0",
  template: { id: "hi-events", version },
  startCommand: ["sh", "-c", start],
  healthcheck: { command: ready, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    APP_KEY: secret(32, "a-zA-Z0-9"),
    JWT_SECRET: secret(64, "a-zA-Z0-9"),
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/api",
    APP_FRONTEND_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    VITE_FRONTEND_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    VITE_API_URL_CLIENT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/api",
    APP_CDN_URL: `${s3Public}/hievents-public`,
    LOG_CHANNEL: "stderr",
    LOG_LEVEL: "info",
    DB_CONNECTION: "pgsql",
    DATABASE_URL: db.env.DATABASE_URL,
    QUEUE_CONNECTION: "redis",
    CACHE_DRIVER: "redis",
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    MAIL_MAILER: "array",
    FILESYSTEM_PUBLIC_DISK: "s3-public",
    FILESYSTEM_PRIVATE_DISK: "s3-private",
    AWS_ENDPOINT: s3Public,
    AWS_USE_PATH_STYLE_ENDPOINT: "true",
    AWS_DEFAULT_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    AWS_PUBLIC_BUCKET: "hievents-public",
    AWS_PRIVATE_BUCKET: "hievents-private",
  },
});

export default template({
  id: "hi-events",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.2",
  name: "Hi.Events",
  description: "Open-source event ticketing and check-in, an Eventbrite alternative with no fee per ticket, on PostgreSQL, Redis and S3 storage.",
  category: "business",
  icon: "hi-events",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Hi.Events", ["hi-events", "postgres", "redis", "s3"])],
});
