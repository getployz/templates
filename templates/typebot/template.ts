import { group, input, inputRef, postgres, redis, ref, rustfs, secret, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["typebot", "chatbot", "forms", "conversational forms", "lead generation", "typeform alternative", "postgres"],
  website: "https://typebot.io",
  repository: "https://github.com/baptisteArno/typebot.io",
  docs: "https://docs.typebot.io/self-hosting/get-started",
  author: "getployz",
  primaryKeyword: "typebot self hosted",
  secondaryKeywords: [
    "self host typebot",
    "typebot docker",
    "typebot hosting",
    "deploy typebot",
    "self hosted chatbot builder",
    "typeform alternative self hosted",
  ],
  title: "Self-host Typebot, the source-available chatbot builder",
  summary: "Run Typebot's builder and bot viewer on PostgreSQL and S3 storage on a server you rent, with no chat limits or per-seat bill.",
  about:
    "Typebot is a source-available chatbot builder. You drag text, inputs, conditions, AI and integration blocks onto a flow, then share the bot as a link or embed it on your site as a bubble, popup or full page. People use it for lead capture, quizzes, onboarding, customer support and conversational forms that feel nicer than a plain form.\n\nSelf-hosting it suits you if your bots get a lot of chats, since a self-hosted Typebot has no chat quota and the server is the whole bill. This template runs Typebot the way its Docker Compose file does: the builder where you design bots, the viewer that serves them to visitors, PostgreSQL for bots and results, Redis for sign-in rate limits, and an S3 store for images and files. Typebot signs you in with a code sent by email, so you give it your SMTP server when you install.",
  replaces: [
    {
      name: "Typebot Starter",
      url: "https://typebot.io/pricing",
      price: "$39 a month for 2,000 chats",
    },
    {
      name: "Typebot Pro",
      url: "https://typebot.io/pricing",
      price: "$89 a month for 10,000 chats",
    },
    {
      name: "Typeform Basic",
      url: "https://www.typeform.com/pricing/",
      price: "$28 a month, billed yearly, for 100 responses",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Typebot address, shown on the typebot service in the dashboard, and enter the email you gave at install. Typebot emails you a 6-digit code through your SMTP server; type it in to sign in.",
    "Choose **Create a typebot**, then **Start from scratch** or a template. Drag blocks such as **Text** and **Text input** onto the flow and connect them.",
    "Choose **Test** to try the bot in the builder, then **Publish**. Typebot gives the bot a link on your viewer address, the viewer service in the dashboard.",
    "Open the bot's link and chat with it, or choose **Share** to embed it on your site as a bubble, popup or page. Answers show up under **Results**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Typebot free?",
      a: "Yes. Typebot is fair-source under the [Functional Source License](https://github.com/baptisteArno/typebot.io/blob/main/LICENSE), which lets you self-host it for your own bots without paying Typebot, with no chat limit. You can't sell a competing hosted Typebot. Each release becomes Apache 2.0 two years later. You pay your hosting provider for the server.",
    },
    {
      q: "Why does Typebot need an SMTP server?",
      a: "Typebot has no passwords. It signs people in with a code it emails them, so without email nobody can sign in, not even you. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun, Amazon SES or your own mail server, and fill in its host, port, username, password and a sender address it accepts when you install. The same server sends bots' **Send email** blocks by default.",
    },
    {
      q: "Who can sign in to the builder?",
      a: "Only you at first: sign-up is off (`DISABLE_SIGNUP=true`), so the email you gave at install is the only one Typebot accepts. Add teammates under **Settings & Members** → **Members** with their email; an invited email can sign in. Your install email is also Typebot's admin email (`ADMIN_EMAIL`), so your workspace gets the Unlimited plan with no chat limit. There's no Ployz login in front of Typebot, because your bots must stay open to visitors.",
    },
    {
      q: "What are the builder and the viewer?",
      a: "The builder, the **typebot** service, is where you sign in and design bots. The viewer, the **viewer** service, serves published bots to visitors on its own address, and runs the chat API your embeds and integrations call. Each has its own https address in the dashboard. A bot's share link and embed code use the viewer address.",
    },
    {
      q: "Can I put my bots on my own domain?",
      a: "Yes. Add your domain to the viewer service in the dashboard and deploy. Typebot reads the viewer's address when it starts, so its share links and embed code use your domain from then on. You can do the same for the builder on the typebot service.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Images and videos you upload into a bot are linked straight from the S3 store, so visitors' browsers load them from it. Only files under `public/` in the `typebot` bucket can be read without a key, and nobody can list the bucket or write to it without the store's generated keys. Files your visitors upload through a **File** input land under `public/` too, so anyone with a file's link can open it. To keep them private, set the input's visibility to **Private**: those files open only through short-lived signed links from the builder.",
    },
    {
      q: "Can Typebot use AI like OpenAI or Anthropic?",
      a: "Yes. Add an **OpenAI**, **Anthropic**, **Mistral**, **Groq** or other AI block to a flow and paste your API key into it as a credential. Typebot encrypts saved credentials with the `ENCRYPTION_SECRET` the template generated for you, so keep it.",
    },
    {
      q: "Where is my data stored?",
      a: "Bots, results and accounts live in PostgreSQL on the postgres service's volume. Uploaded images and files live in the S3 store, on the s3 service's volume. The typebot and viewer services keep no volume, so they can move between servers. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
  ],
  license: "FSL-1.1-ALv2",
  licenseNote: "Typebot's Functional Source License is source-available, not OSI open source: you may not offer it as a competing service, and each release turns Apache 2.0 after two years.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 647,
    services: {
      typebot: 354,
      viewer: 189,
      postgres: 43,
      redis: 18,
      s3: 43,
    },
    diskMb: 15,
  },
  pairsWith: ["n8n", "umami", "twenty", "mailpit"],
};

const builderImage = "baptistearno/typebot-builder:3.19";
const viewerImage = "baptistearno/typebot-viewer:3.19";

const db = postgres("postgres", { database: "typebot" });
const cache = redis("redis");
const s3 = rustfs("s3", { buckets: "typebot", public: true, publicRead: ["typebot/public/*"] });

const shared: Record<string, EnvInput> = {
  HOSTNAME: "0.0.0.0",
  DATABASE_URL: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
  DISABLE_SIGNUP: "true",
  SMTP_HOST: inputRef("SMTP_HOST"),
  SMTP_PORT: inputRef("SMTP_PORT"),
  SMTP_USERNAME: inputRef("SMTP_USERNAME"),
  SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
  NEXT_PUBLIC_SMTP_FROM: `Typebot <${inputRef("SMTP_FROM")}>`,
  S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  S3_REGION: s3.env.S3_REGION,
  S3_BUCKET: "typebot",
  S3_ENDPOINT: ref("s3", "PLOYZ_PUBLIC_DOMAIN"),
};

const builder = service("typebot", {
  image: builderImage,
  template: { id: "typebot", version: 5 },
  healthcheck: { path: "/api/auth/providers", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  env: {
    NEXTAUTH_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    NEXT_PUBLIC_VIEWER_URL: "https://${{ viewer.PLOYZ_PUBLIC_DOMAIN }}",
    ENCRYPTION_SECRET: { value: secret(32), exported: true },
    ...shared,
  },
});

const viewer = service("viewer", {
  image: viewerImage,
  healthcheck: { path: "/api/healthz", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    NEXTAUTH_URL: ref("typebot", "NEXTAUTH_URL"),
    NEXT_PUBLIC_VIEWER_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ENCRYPTION_SECRET: ref("typebot", "ENCRYPTION_SECRET"),
    ...shared,
  },
});

export default template({
  id: "typebot",
  version: 5,
  requires: ["healthcheck_port"],
  appVersion: "3.19",
  name: "Typebot",
  description: "Source-available chatbot builder: design bots and conversational forms, publish them on their own viewer, with PostgreSQL and S3 storage.",
  category: "marketing",
  icon: "typebot",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Your email",
      hint: "Typebot signs you in with a code sent to this address. Put your own, in lowercase: it's the only email that can sign in until you invite others.",
      required: true,
      format: "email",
      pattern: "[^A-Z]+",
    }),
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Typebot has no passwords and emails sign-in codes, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com.",
      required: true,
      pattern: "[A-Za-z0-9.-]+",
    }),
    input.number("SMTP_PORT", {
      label: "SMTP port",
      hint: "587 for STARTTLS, which most providers offer.",
      required: true,
      default: 587,
      min: 1,
      max: 65535,
    }),
    input.string("SMTP_USERNAME", {
      label: "SMTP username",
      hint: "Leave empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Leave empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Typebot's emails come from, which your SMTP provider must accept, such as bots@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [builder, viewer, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Typebot", ["typebot", "viewer", "postgres", "redis", "s3"])],
});
