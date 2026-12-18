import { config, group, hex, input, inputRef, postgres, redis, ref, rustfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "plunk" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 5, buckets: "uploads", public: true, publicRead: ["uploads/*"] });

/**
 * Plunk's image runs its API, worker, dashboard and nginx together, and nginx picks the app by host name: the
 * dashboard on DASHBOARD_DOMAIN, the API on any other. The plunk service's own address is the dashboard, and this
 * gateway gives the API its own address by passing requests on with their host name. Plunk scopes its session cookie
 * to the API's registrable domain, which for a generated address is the shared ployz.app, so the gateway drops the
 * cookie's Domain and the browser keeps it for the API's own host.
 */
const api = service("api", {
  image: "caddy:2",
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    PLUNK: `${ref("plunk", "PLOYZ_PRIVATE_DOMAIN")}:80`,
  },
});

const app = service("plunk", {
  image: "ghcr.io/useplunk/plunk:0.20",
  template: { id: "plunk", version },
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    NODE_ENV: "production",
    DATABASE_URL: db.env.DATABASE_URL,
    DIRECT_DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    JWT_SECRET: hex(32),
    TWO_FACTOR_ENABLED: "true",
    TWO_FACTOR_ENCRYPTION_KEY: secret(43, "A-Za-z0-9+/"),
    USE_HTTPS: "true",
    DASHBOARD_DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    API_DOMAIN: ref("api", "PLOYZ_PUBLIC_DOMAIN"),
    LANDING_URI: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WIKI_URI: "https://docs.useplunk.com",
    AWS_SES_REGION: inputRef("AWS_SES_REGION"),
    AWS_SES_ACCESS_KEY_ID: inputRef("AWS_SES_ACCESS_KEY_ID"),
    AWS_SES_SECRET_ACCESS_KEY: inputRef("AWS_SES_SECRET_ACCESS_KEY"),
    SES_CONFIGURATION_SET: "plunk-tracking",
    SES_CONFIGURATION_SET_NO_TRACKING: "plunk-no-tracking",
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_ACCESS_KEY_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
    S3_BUCKET: "uploads",
    S3_PUBLIC_URL: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/uploads`,
    S3_FORCE_PATH_STYLE: "true",
    AUTO_PROJECT_DISABLE: "false",
    DISABLE_SIGNUPS: "false",
    SMTP_DOMAIN: "localhost",
  },
});

export default template({
  id: "plunk",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.20",
  name: "Plunk",
  description: "Open-source email platform on your own Amazon SES: transactional email, campaigns and workflows, on PostgreSQL, Redis and S3 storage.",
  category: "communication",
  icon: "plunk",
  inputs: [
    input.string("AWS_SES_ACCESS_KEY_ID", {
      label: "AWS access key ID",
      hint: "An IAM user's access key with the SES permissions Plunk's docs list, such as AKIA… Capital letters and digits only.",
      required: true,
      pattern: "[A-Z0-9]{16,128}",
    }),
    input.secret("AWS_SES_SECRET_ACCESS_KEY", {
      label: "AWS secret access key",
      hint: "The secret that goes with that access key.",
    }),
    input.string("AWS_SES_REGION", {
      label: "AWS region",
      hint: "The SES region Plunk sends from, such as us-east-1 or eu-west-1. Lowercase letters, digits and dashes only.",
      required: true,
      default: "us-east-1",
      pattern: "[a-z]{2}(-[a-z]+)+-[0-9]+",
    }),
  ],
  services: [app, api, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [
    config(
      "api-proxy",
      [{ name: "Caddyfile", content: "{\n\tservers {\n\t\ttrusted_proxies static private_ranges\n\t}\n}\n\n:8080 {\n\treverse_proxy {$PLUNK} {\n\t\theader_down Set-Cookie \"(?i);\\s*domain=[^;]*\" \"\"\n\t}\n}\n" }],
      [{ service: "api", path: "/etc/caddy" }],
    ),
    ...s3.configs,
  ],
  groups: [group("Plunk", ["plunk", "api", "postgres", "redis", "s3"])],
});


export const meta: TemplateMeta = {
  tags: ["plunk", "email platform", "transactional email", "email marketing", "amazon ses", "sendgrid alternative", "postgres"],
  website: "https://www.useplunk.com",
  repository: "https://github.com/useplunk/plunk",
  docs: "https://docs.useplunk.com/self-hosting/introduction",
  author: "getployz",
  primaryKeyword: "plunk self hosted",
  secondaryKeywords: [
    "self host plunk",
    "plunk docker",
    "plunk email",
    "open source email platform",
    "self hosted sendgrid alternative",
    "amazon ses email marketing",
  ],
  title: "Self-host Plunk, the open-source email platform on Amazon SES",
  summary: "Run Plunk on your own server with PostgreSQL, Redis and S3: transactional email, campaigns and workflows that send through your own Amazon SES account.",
  about:
    "Plunk is an open-source email platform that puts transactional email, marketing campaigns and automations in one place, an alternative to SendGrid, Resend, Mailgun or Loops. Your app sends email and tracks events through Plunk's API. Contacts gather in one list with custom fields, segments pick them out with filters, and workflows react to events with emails, delays, conditions and webhooks. Campaigns go to a segment from a visual or HTML editor, and Plunk handles unsubscribes, bounces and complaints, verifies your sending domains with DKIM, and tracks opens and clicks.\n\nSelf-hosting suits you if you send a lot: Plunk sends through your own Amazon SES account, which charges $0.10 per 1,000 emails, and has no limit on contacts. This template runs Plunk's official image on PostgreSQL, Redis and an S3 store for uploaded images. The **plunk** service is the dashboard, and the **api** service gives Plunk's API its own address for your apps, SES notifications and the one-click unsubscribe header. You give Plunk an AWS access key when you install.",
  replaces: [
    { name: "SendGrid Essentials", url: "https://www.twilio.com/en-us/products/email-api/pricing", price: "from $19.95 a month for 50,000 emails" },
    { name: "Plunk Cloud", url: "https://www.useplunk.com/pricing", price: "€0.001 per email after 1,000 a month" },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Amazon SES bills you $0.10 per 1,000 emails you send.",
  },
  firstSteps: [
    "Open your Plunk address, shown on the plunk service in the Ployz dashboard, choose **Sign up**, and create your account with an email and password. Then name your first project.",
    "Close sign-up so nobody else can make an account and send through your AWS account: have teammates sign up first and add them under **Settings** → **Team**, then on the plunk service in the Ployz dashboard set the `DISABLE_SIGNUPS` variable to `true` and deploy.",
    "In the AWS console, follow Plunk's [AWS SES setup](https://docs.useplunk.com/self-hosting/email-setup) guide: create an SNS topic subscribed to `https://<your api address>/webhooks/sns`, and the SES configuration sets `plunk-tracking` and `plunk-no-tracking` publishing to it. Plunk names one of them on every send, so sending fails until both exist.",
    "Under **Settings** → **Domains**, add the domain you send from and add the DNS records Plunk shows at your DNS provider. Plunk checks them with Amazon SES and marks the domain verified.",
    "Create a secret key under **Settings** → **General** → **API keys** and send your first email with `POST /v1/send` on the address of the **api** service, or create a template and a campaign in the dashboard. Sent emails show up under **Activity**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Plunk free?",
      a: "Yes. Plunk is open source under the AGPL-3.0 license, and a self-hosted instance has no limit on emails or contacts and no Plunk branding in your emails. You pay your hosting provider for the server and Amazon SES for the emails it sends, $0.10 per 1,000.",
    },
    {
      q: "What do I need from AWS?",
      a: "An IAM user with an access key and the SES permissions in Plunk's [AWS SES setup](https://docs.useplunk.com/self-hosting/email-setup) guide, which you give Plunk when you install, in the region you send from. Then follow the rest of that guide, which isn't optional: create an SNS topic subscribed to `https://<your api address>/webhooks/sns`, and two SES configuration sets named `plunk-tracking` and `plunk-no-tracking` that publish to it. Plunk names one of the two on every email, so SES refuses to send until both exist, and the topic brings back deliveries, opens, clicks, bounces and complaints. The template already sets those names. A new SES account is in the sandbox and sends only to verified addresses until you request production access.",
    },
    {
      q: "Why are there two addresses?",
      a: "Plunk's dashboard and its API are separate apps in one container, told apart by address. The **plunk** service's address is the dashboard you sign in to. The **api** service's address is Plunk's API: your apps send to it, SES notifications arrive at it, and the one-click unsubscribe header in each email points at it. To use your own domains, add one to each service; give both the same parent domain, such as `app.example.com` and `api.example.com`.",
    },
    {
      q: "Who can sign up?",
      a: "Anyone who reaches the dashboard can create an account until you set `DISABLE_SIGNUPS` to `true` on the plunk service and deploy, so do it once you and your teammates have signed up. Every account can make its own projects and send through your AWS account. Plunk adds only existing accounts to a project under **Settings** → **Team**, so to add someone later, set it back to `false` for a while. Plunk keeps its own accounts, with optional two-factor authentication under **Account**, so there's no Ployz login in front of it; the API, SES notifications and unsubscribe pages also have to stay public.",
    },
    {
      q: "Can I reset a forgotten password?",
      a: "Only once Plunk can email you. Plunk sends its own emails, such as password resets and security notices, through one of its projects: create a project for it, verify its domain, then add `PLUNK_API_KEY` with that project's secret key and `PLUNK_FROM_ADDRESS` with a sender on that domain to the plunk service, and deploy. Until then, nothing is emailed and the reset link is never written to the logs.",
    },
    {
      q: "Can my apps send through SMTP?",
      a: "Not with this template. Plunk's SMTP relay needs SMTP ports open to the internet with a TLS certificate, and Ployz routes only web traffic. Send through the API, or through Plunk's SDKs and integrations.",
    },
    {
      q: "Where is my data stored?",
      a: "Projects, contacts, events, templates, campaigns, workflows and email history live in PostgreSQL on the postgres service's volume. Redis holds the sending queues, and images you upload in the editor go to the `uploads` bucket in the S3 store, which is public so they load in your recipients' inboxes. The plunk service keeps nothing on disk. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 460,
    services: {
      plunk: 374,
      api: 14,
      postgres: 50,
      redis: 6,
      s3: 16,
    },
    diskMb: 15,
  },
  pairsWith: ["usesend", "listmonk", "n8n", "twenty"],
};
