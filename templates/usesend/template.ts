import { group, hex, input, inputRef, postgres, redis, ref, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "usesend" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 5, buckets: "usesend", public: true, publicRead: ["usesend/*"] });
const s3Url = `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`;

const app = service("usesend", {
  image: "usesend/usesend:v1.11.1",
  template: { id: "usesend", version },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    HOSTNAME: "0.0.0.0",
    PORT: "3000",
    NEXTAUTH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    NEXTAUTH_SECRET: hex(32),
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    GITHUB_ID: inputRef("GITHUB_ID"),
    GITHUB_SECRET: inputRef("GITHUB_SECRET"),
    AWS_ACCESS_KEY_ID: inputRef("AWS_ACCESS_KEY_ID"),
    AWS_SECRET_ACCESS_KEY: inputRef("AWS_SECRET_ACCESS_KEY"),
    AWS_DEFAULT_REGION: inputRef("AWS_REGION"),
    S3_COMPATIBLE_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    S3_COMPATIBLE_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_COMPATIBLE_API_URL: s3Url,
    S3_COMPATIBLE_PUBLIC_URL: `${s3Url}/usesend`,
    S3_COMPATIBLE_BUCKET: "usesend",
  },
});

export default template({
  id: "usesend",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.11",
  name: "useSend",
  description: "Open-source email sending platform on your own Amazon SES: a REST API and SDKs, campaigns and delivery tracking, on PostgreSQL and Redis.",
  category: "communication",
  icon: "usesend",
  inputs: [
    input.string("GITHUB_ID", {
      label: "GitHub OAuth app Client ID",
      hint: "useSend signs people in with GitHub. Create an OAuth app in GitHub under Settings → Developer settings → OAuth Apps and paste its Client ID. Letters, digits, dots, dashes and underscores only.",
      required: true,
      pattern: "[A-Za-z0-9._-]+",
    }),
    input.secret("GITHUB_SECRET", {
      label: "GitHub OAuth app client secret",
      hint: "Generate a client secret on the same OAuth app and paste it here.",
    }),
    input.string("AWS_ACCESS_KEY_ID", {
      label: "AWS access key ID",
      hint: "An IAM user's access key with the AmazonSESFullAccess and AmazonSNSFullAccess policies, such as AKIA… Capital letters and digits only.",
      required: true,
      pattern: "[A-Z0-9]{16,128}",
    }),
    input.secret("AWS_SECRET_ACCESS_KEY", {
      label: "AWS secret access key",
      hint: "The secret that goes with that access key.",
    }),
    input.string("AWS_REGION", {
      label: "Default AWS region",
      hint: "The SES region useSend suggests when you set it up, such as us-east-1 or eu-west-1. Lowercase letters, digits and dashes only.",
      required: true,
      default: "us-east-1",
      pattern: "[a-z]{2}(-[a-z]+)+-[0-9]+",
    }),
  ],
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [...s3.configs],
  groups: [group("useSend", ["usesend", "postgres", "redis", "s3"])],
});


export const meta: TemplateMeta = {
  tags: ["usesend", "unsend", "email api", "transactional email", "amazon ses", "resend alternative", "postgres"],
  website: "https://usesend.com",
  repository: "https://github.com/usesend/useSend",
  docs: "https://docs.usesend.com/self-hosting/overview",
  author: "getployz",
  primaryKeyword: "usesend self hosted",
  secondaryKeywords: [
    "self host usesend",
    "usesend docker",
    "unsend self hosted",
    "open source resend alternative",
    "self hosted email api",
    "amazon ses dashboard",
  ],
  title: "Self-host useSend, the open-source Resend alternative on Amazon SES",
  summary: "Run useSend on your own server with PostgreSQL and Redis: an email API, campaigns and delivery tracking that send through your own Amazon SES account.",
  about:
    "useSend (formerly Unsend) is an open-source email sending platform for developers, an alternative to Resend, SendGrid and Postmark that sends through your own Amazon SES account. Your apps send transactional email through its REST API or its SDKs for TypeScript, Python and Go. It verifies your sending domains with DKIM and SPF records, follows every email through sent, delivered, bounced, complained, opened and clicked, and keeps suppression lists. It also has contact books, a visual editor for templates and marketing campaigns, webhooks, and teams with API keys per domain.\n\nSelf-hosting suits you if you send a lot: Amazon SES charges $0.10 per 1,000 emails, a fraction of a hosted email API, and useSend adds the dashboard, analytics and API that SES lacks. This template runs the official useSend image on PostgreSQL, with Redis for its sending queues and an S3 store for images in your campaigns. You sign in with GitHub and give useSend an AWS access key when you install.",
  replaces: [
    { name: "Resend Pro", url: "https://resend.com/pricing", price: "$20 a month for 50,000 emails" },
    { name: "SendGrid Essentials", url: "https://www.twilio.com/en-us/products/email-api/pricing", price: "from $19.95 a month for 50,000 emails" },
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
    "Open your useSend address, shown on the usesend service in the Ployz dashboard. In your GitHub OAuth app, set the **Authorization callback URL** to that address followed by `/api/auth/callback/github`.",
    "Choose **Continue with GitHub** and authorize the app. The first person to sign in gets the account and becomes the admin, so do it right after the deploy; after that, only people you invite can join.",
    "useSend asks for its SES settings: keep the region, set **Callback URL** to your useSend address, and choose **Create**. It sets up SES and SNS in your AWS account so delivery events come back. Then name your team.",
    "Under **Domains**, choose **Add domain**, add the DNS records it shows at your DNS provider, and choose **Verify domain**. Then create a key under **Developer settings** → **API Keys** and send your first email with `POST /api/v1/emails` or one of useSend's SDKs. It shows up under **Emails** as Delivered.",
  ],
  faqs: [
    {
      q: "Is self-hosted useSend free?",
      a: "Yes. useSend is open source under the AGPL-3.0 license, and a self-hosted instance has no plan limits on emails, domains, contacts or team members. You pay your hosting provider for the server and Amazon SES for the emails it sends, $0.10 per 1,000.",
    },
    {
      q: "What do I need before I install?",
      a: "Two things. A **GitHub OAuth app**, because useSend signs people in with GitHub: create one under GitHub **Settings** → **Developer settings** → **OAuth Apps**, with any placeholder for the homepage and the callback URL, which GitHub requires, and paste its Client ID and a client secret. You fix the callback URL once you know your useSend address. And an **AWS access key** for an IAM user with the AmazonSESFullAccess and AmazonSNSFullAccess policies, so useSend can send through SES and set up the SNS topic that reports deliveries.",
    },
    {
      q: "Who can sign in?",
      a: "The first GitHub account to sign in creates the account and becomes the instance admin. After that, useSend turns away anyone who isn't invited: add teammates under **Settings** → **Team** by email, and they sign in with a GitHub account using that email address. There's no Ployz login in front of useSend, because its API, SNS delivery callbacks, unsubscribe links and campaign images must stay reachable from the internet.",
    },
    {
      q: "Why do my emails only go to verified addresses?",
      a: "A new Amazon SES account starts in the sandbox: it sends only to addresses and domains you verified, up to 200 a day. Request production access in the SES console under **Account dashboard** → **Request production access**; AWS usually answers within a day.",
    },
    {
      q: "Can my apps send through SMTP?",
      a: "Not with this template. useSend's SMTP relay is a separate server that needs SMTP ports open to the internet, and Ployz routes only web traffic, so the **SMTP** tab under **Developer settings** describes useSend Cloud's relay, not yours. Send through the REST API or an SDK instead; most frameworks have a Resend-style HTTP transport that works with a small change.",
    },
    {
      q: "Where is my data stored?",
      a: "Teams, domains, emails, contacts, campaigns and delivery events live in PostgreSQL on the postgres service's volume. Redis holds the sending and webhook queues, and images you add to campaigns go to the `usesend` bucket in the S3 store, which is public so they load in your recipients' inboxes. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too. To cap how long email bodies are kept, add `EMAIL_CLEANUP_DAYS` to the usesend service.",
    },
    {
      q: "Can I switch AWS accounts or regions later?",
      a: "Yes. The AWS keys are variables on the usesend service, so change them there and deploy. To send from another region, open **Admin** and choose **Add SES configuration**; each domain is sent from the region it was added in.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 307,
    services: {
      usesend: 174,
      postgres: 56,
      redis: 11,
      s3: 66,
    },
    diskMb: 15,
  },
  pairsWith: ["n8n", "listmonk", "mailpit", "twenty"],
};
