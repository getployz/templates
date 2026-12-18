import { group, hex, input, inputRef, postgres, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["rallly", "scheduling", "polls", "meeting-poll", "doodle-alternative", "postgres"],
  website: "https://rallly.co",
  repository: "https://github.com/lukevella/rallly",
  docs: "https://support.rallly.co/self-hosting/introduction",
  author: "getployz",
  primaryKeyword: "rallly self hosted",
  secondaryKeywords: [
    "self host rallly",
    "rallly docker",
    "doodle alternative self hosted",
    "open source scheduling poll",
    "meeting poll self hosted",
  ],
  title: "Self-host Rallly, the open-source Doodle alternative",
  summary: "Run Rallly on PostgreSQL and S3 storage on a server you rent: create scheduling polls, share a link and pick the time that suits everyone.",
  about:
    "Rallly is an open-source app for finding a time to meet, in the spirit of Doodle. You create a poll with a few dates or time slots, share its link, and each participant marks which options work for them, with no account needed to vote. Rallly shows the results side by side, and when you pick the final time it emails everyone a calendar invite.\n\nIt suits anyone who schedules meetings, events or calls across people outside one calendar system. This template runs Rallly on PostgreSQL, with an S3 store for profile pictures, space icons and branding images, so the rallly service keeps nothing on disk. Rallly signs people in with a code sent by email until they set a password, so you give it your SMTP server when you install.",
  replaces: [
    {
      name: "Doodle Professional",
      url: "https://help.doodle.com/en/articles/9457366-how-much-does-doodle-cost",
      price: "$132 a year",
    },
    {
      name: "Rallly Pro",
      url: "https://rallly.co/pricing",
      price: "$6 per seat a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Rallly address, shown on the rallly service in the Ployz dashboard, once the deploy finishes.",
    "Rallly opens on its sign-in page. Enter the admin email you gave at install, choose **Continue with email**, and type in the 6-digit code Rallly emails you through your SMTP server. Then enter your name, pick **Personal**, and choose **Continue**.",
    "Open `/control-panel` on your Rallly address and choose **Make me an admin** to claim the admin role.",
    "Choose **Create**, give the poll a title, pick a few dates on the calendar, and choose **Create poll**. Choose **Copy invite link** and share it; participants vote without an account.",
    "When the votes are in, open the poll's **Results**, pick the best option and choose **Finalize and notify**. Rallly emails everyone who left an email a calendar invite.",
  ],
  faqs: [
    {
      q: "Is self-hosted Rallly free?",
      a: "Rallly is open source under the AGPLv3 and free for one user, with no limit on polls or participants. People who only vote on polls don't count as users. To give more people their own accounts and invite them to a shared space, Rallly asks you to buy a perpetual license for Rallly 4: $49 for up to 5 users or $499 for up to 50. It's an honor system, so Rallly keeps working past the limit and shows a reminder. You pay your hosting provider for the server.",
    },
    {
      q: "Why does Rallly need an SMTP server?",
      a: "Rallly signs people in with a code it emails them, and it emails participants when you pick a final time. A password is optional and only exists once someone sets one under **Settings** → **Security**, so without email nobody can sign in the first time, not even you. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun or Amazon SES, and fill in its host, port, username, password and a sender address it accepts when you install. For a server that only offers implicit TLS on port 465, set the port to 465 and add `SMTP_SECURE=true` to the rallly service.",
    },
    {
      q: "Who can sign up to my Rallly?",
      a: "Anyone who can reach the address can create an account with a working email, and anyone can vote on a poll they have the link to. Rallly keeps its own accounts, so there's no Ployz login in front of it, and poll links stay open to participants. After you claim the admin role, open **Control Panel** → **Settings** and turn **User registration** off, or add `ALLOWED_EMAILS` to the rallly service with the addresses or domains allowed to sign in, such as `*@example.com`.",
    },
    {
      q: "How do I become the admin?",
      a: "The email you gave at install is Rallly's `INITIAL_ADMIN_EMAIL`. Sign in with it, open `/control-panel` and choose **Make me an admin**. The control panel manages users, registration, your license and branding. To make someone else admin later, do it from **Control Panel** → **Users**.",
    },
    {
      q: "Can Rallly add meeting links and calendar invites?",
      a: "Yes. When you finalize a poll, Rallly emails participants an invite they can add to any calendar. Signed-in users can also connect Google or Microsoft calendars to see conflicts, and add Google Meet, Zoom, Teams or Webex links, once you add the OAuth apps from Rallly's [self-hosting docs](https://support.rallly.co/self-hosting/conferencing) as variables on the rallly service.",
    },
    {
      q: "Where does Rallly keep my data?",
      a: "Accounts, polls, votes and comments live in the PostgreSQL service. Profile pictures, space icons and branding images go to the `rallly` bucket in the S3 store, which is private: Rallly reads and serves them itself. The rallly service keeps nothing on disk, so it can move between servers. The template generates `SECRET_PASSWORD`, which encrypts sign-in sessions; keep it.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["calcom", "n8n", "umami", "mailpit"],
};

const db = postgres("postgres", { database: "rallly" });
const s3 = rustfs("s3", { sizeGb: 5, buckets: "rallly" });

const app = service("rallly", {
  image: "lukevella/rallly:4",
  template: { id: "rallly", version: 2 },
  healthcheck: { path: "/api/status", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    NEXT_PUBLIC_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SECRET_PASSWORD: hex(32),
    DATABASE_URL: db.env.DATABASE_URL,
    SUPPORT_EMAIL: inputRef("ADMIN_EMAIL"),
    INITIAL_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    NOREPLY_EMAIL: inputRef("SMTP_FROM"),
    SMTP_HOST: inputRef("SMTP_HOST"),
    SMTP_PORT: inputRef("SMTP_PORT"),
    SMTP_USER: inputRef("SMTP_USERNAME"),
    SMTP_PWD: inputRef("SMTP_PASSWORD"),
    SMTP_REJECT_UNAUTHORIZED: "true",
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_BUCKET_NAME: "rallly",
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "rallly",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "4",
  name: "Rallly",
  description: "Open-source scheduling polls, a Doodle alternative: share a link, collect votes and pick a time, on PostgreSQL and S3 storage.",
  category: "productivity",
  icon: "rallly",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "Sign in with this address to claim Rallly's admin role. Rallly also shows it to users as the support contact.",
      required: true,
      format: "email",
    }),
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Rallly emails sign-in codes, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com. Letters, digits, dots and dashes only.",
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
      hint: "The address Rallly's emails come from, which your SMTP provider must accept, such as polls@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Rallly", ["rallly", "postgres", "s3"])],
});
