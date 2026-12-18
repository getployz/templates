import { group, hex, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "v0.42.0";

const db = postgres("postgres", { database: "fider" });

const app = service("fider", {
  image: `getfider/fider:${VERSION}`,
  template: { id: "fider", version },
  healthcheck: { path: "/_health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATABASE_URL: db.env.DATABASE_URL,
    JWT_SECRET: hex(32),
    EMAIL_NOREPLY: inputRef("SMTP_FROM"),
    EMAIL_SMTP_HOST: inputRef("SMTP_HOST"),
    EMAIL_SMTP_PORT: inputRef("SMTP_PORT"),
    EMAIL_SMTP_USERNAME: inputRef("SMTP_USERNAME"),
    EMAIL_SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
  },
});

export default template({
  id: "fider",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION.slice(1),
  name: "Fider",
  description: "Open-source customer feedback board: people post ideas, vote and comment, and you share what's planned, on PostgreSQL.",
  category: "support",
  icon: "fider",
  inputs: [
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Fider signs people in with emailed codes, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com. Letters, digits, dots and dashes only.",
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
      hint: "Fill in both the username and the password, or leave both empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Fill in both the username and the password, or leave both empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Fider's emails come from, which your SMTP provider must accept, such as feedback@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Fider", ["fider", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["fider", "feedback board", "feature requests", "customer feedback", "roadmap", "canny alternative", "postgres"],
  website: "https://fider.io",
  repository: "https://github.com/getfider/fider",
  docs: "https://docs.fider.io/self-hosted/",
  author: "getployz",
  primaryKeyword: "fider self hosted",
  secondaryKeywords: [
    "self host fider",
    "fider docker",
    "open source feedback board",
    "canny alternative self hosted",
    "feature request voting tool",
    "self hosted customer feedback",
  ],
  title: "Self-host Fider, the open-source customer feedback board",
  summary: "Run Fider with PostgreSQL on a server you rent: let customers post ideas and vote on them, and tell them what's planned, without per-user pricing.",
  about:
    "Fider is an open-source feedback board, an alternative to Canny or UserVoice. Your customers or your team post ideas and feature requests, vote for the ones they want and discuss them in comments, so the most wanted ideas rise to the top. You reply as the team, merge duplicates, tag posts, and mark each one open, planned, started, completed or declined, and everyone following the post hears about it by email. Fider comes in many languages, takes your logo and custom CSS, can be a public board or a private one for your team, and has webhooks and an API to connect it to Slack, Discord or your own tools.\n\nSelf-hosting suits you if you want an unlimited board with no tracked-user pricing and your feedback on your own server. This template runs Fider's official image on PostgreSQL, which also stores uploaded images, so the fider service keeps nothing on disk. Fider signs people in with a code it emails them, so you give it your SMTP server when you install.",
  replaces: [
    { name: "Canny Pro", url: "https://canny.io/pricing", price: "$79 a month billed yearly" },
    { name: "Fider Pro", url: "https://fider.io/pricing", price: "$25 a month" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Fider address, shown on the fider service in the Ployz dashboard, once the deploy finishes.",
    "Fider opens on its setup form. Enter your name, your email and the name of your board, and choose **Confirm**. Open the link Fider emails you through your SMTP server to activate the board; you're its administrator. Later, choose **Sign in** and type in the code Fider emails you.",
    "Open **Site Settings** under your avatar: **General** for your board's name, welcome message and logo, and **Privacy** to make the board private or stop people from signing up on their own.",
    "Back on the board, choose **Enter your suggestion here...**, give your idea a title and a description, and choose **Submit your idea**. Share your Fider address with your customers so they can sign in with their email, vote and comment.",
    "Open a post, open its **⋯** menu, choose **Update Status**, pick a status such as **Planned** or **Completed**, add a note and choose **Submit**. Everyone who follows the post gets an email.",
  ],
  faqs: [
    {
      q: "Is self-hosted Fider free?",
      a: "Yes. Fider is open source under the AGPL-3.0 license, and a self-hosted board has no limit on posts, voters or team members. You pay your hosting provider for the server and your SMTP provider for the emails it sends.",
    },
    {
      q: "Why does Fider need an SMTP server?",
      a: "Fider has no passwords: it emails the link that activates your board and a code each time someone signs in, you included, and it emails people when a post they follow changes. Without email nobody can sign in. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun or Amazon SES, and fill in its host, port, username, password and a sender address it accepts when you install. For a server that only offers implicit TLS on port 465, set the port to 465 and add `EMAIL_SMTP_ENABLE_IMPLICIT_TLS` with the value `true` to the fider service.",
    },
    {
      q: "Who can see and use my board?",
      a: "By default anyone with the address can read the board, and anyone who signs in with their email can post, vote and comment. Under **Site Settings** → **Privacy**, turn on **Private Board** so only registered and invited people can see it, **Disable Sign-ups** to keep the board public but stop new accounts, or **Content Moderation** to approve new posts and comments first. Invite people under **Site Settings** → **Invitations**, and make teammates collaborators or administrators under **Site Settings** → **Users**. Fider keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Can people sign in with Google or GitHub?",
      a: "Yes. For GitHub, create an OAuth app with the callback URL `https://<your Fider address>/oauth/github/callback`, then add `OAUTH_GITHUB_CLIENTID` and `OAUTH_GITHUB_SECRET` to the fider service and deploy; Google (`OAUTH_GOOGLE_CLIENTID`, `OAUTH_GOOGLE_SECRET`) and Facebook work the same way. Any other OAuth 2.0 provider, such as your company's identity provider, is added under **Site Settings** → **Authentication** → **Add new**.",
    },
    {
      q: "Can Fider notify Slack or Discord?",
      a: "Yes. Under **Site Settings** → **Webhooks**, send new posts, comments and status changes to Slack, Discord, n8n or any URL. Administrators and collaborators find their API key, for reading and writing posts from your own tools, under **My Settings**.",
    },
    {
      q: "Where is my data stored?",
      a: "Posts, votes, comments, users, settings and uploaded images all live in PostgreSQL on the postgres service's volume. The fider service keeps nothing on disk, so it can move between servers. The template generates `JWT_SECRET`, which signs sessions; changing it signs everyone out. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 60,
    services: {
      fider: 23,
      postgres: 37,
    },
    diskMb: 14,
  },
  pairsWith: ["chatwoot", "n8n", "umami", "plane", "formbricks"],
};
