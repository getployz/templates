import { group, hex, postgres, redis, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "reactive_resume" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { buckets: "reactive-resume" });

const app = service("reactive-resume", {
  image: "amruthpillai/reactive-resume:v6",
  template: { id: "reactive-resume", version },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  env: {
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TRUSTED_PROXIES: "10.210.0.0/16,fdcd::/16",
    DATABASE_URL: db.env.DATABASE_URL,
    AUTH_SECRET: hex(32),
    ENCRYPTION_SECRET: hex(32),
    REDIS_URL: cache.env.REDIS_URL,
    STORAGE_BACKEND: "s3",
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_BUCKET: "reactive-resume",
    S3_FORCE_PATH_STYLE: "true",
  },
});

export default template({
  id: "reactive-resume",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6",
  name: "Reactive Resume",
  description: "A free and open-source resume builder: write, design and share resumes and cover letters, and export them as PDFs, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "reactive-resume",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [...s3.configs],
  groups: [group("Reactive Resume", ["reactive-resume", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["reactive-resume", "resume", "cv", "resume-builder", "cover-letter", "pdf", "job-search"],
  website: "https://rxresu.me",
  repository: "https://github.com/AmruthPillai/Reactive-Resume",
  docs: "https://docs.rxresu.me",
  author: "getployz",
  primaryKeyword: "reactive resume self hosted",
  secondaryKeywords: [
    "self host reactive resume",
    "reactive resume docker",
    "open source resume builder",
    "self hosted resume builder",
    "free resume builder no sign up",
    "resume.io alternative",
  ],
  title: "Self-host Reactive Resume, the free and open-source resume builder",
  summary: "Run Reactive Resume on a server you rent: build resumes and cover letters in your browser, share them by link and export PDFs, with your data on your server.",
  about:
    "Reactive Resume is a free and open-source resume builder. You fill in your experience, education, skills and projects in an editor that shows the page as you type, pick one of its templates, change fonts, colors and layout, and download a PDF. It also writes cover letters, keeps several resumes side by side, tracks the jobs you apply to, and gives each resume a public link you can share or lock with a password. It imports from LinkedIn exports and JSON Resume files, and an optional AI assistant can rewrite and tailor your resume with your own provider key.\n\nThis template runs the official image with PostgreSQL for accounts and resumes, Redis for shared rate limits and the assistant's live replies, and an S3 store (SeaweedFS) for profile pictures and other uploads, so the reactive-resume service keeps nothing on disk. PDFs are made by the app itself, with no headless browser to run. Each person signs up with their own account, and you can close sign-up once yours exists.",
  replaces: [
    {
      name: "Resume.io",
      url: "https://resume.io/pricing",
      price: "$2.95 for a 7-day trial, then $29.95 every 4 weeks",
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
    "Open your Reactive Resume address, shown on the reactive-resume service in the Ployz dashboard, once the deploy finishes.",
    "Choose **Build your resume**, enter your name, email and a password, and choose **Create account**. You're signed in at once and land on **Today**.",
    "Choose **Start blank** (or **Try a sample**, or **Choose a file** to import a LinkedIn or JSON Resume export). Open **Basics** to add your headline and a photo, then fill in **Experience**, **Education** and **Skills**, and watch the page update as you type. **Design** picks the template, colors and fonts.",
    "Choose **Download PDF**. To share it as a web page, open **Share**, choose **Publish** and copy the link.",
  ],
  faqs: [
    {
      q: "Is self-hosted Reactive Resume free?",
      a: "Yes. Reactive Resume is open source under the MIT license, with every feature, template and export free and no paid plan. You pay your hosting provider for the server.",
    },
    {
      q: "Who can sign up to my Reactive Resume?",
      a: "Anyone who can reach the address can create an account, and Reactive Resume keeps its own accounts, so there's no Ployz login in front of it. Each person sees only their own resumes. Once you and anyone you want have signed up, add `FLAG_DISABLE_SIGNUPS=true` to the reactive-resume service in the dashboard and deploy; existing accounts keep working.",
    },
    {
      q: "Does it need an email server?",
      a: "No, but some things wait for one. Without SMTP, Reactive Resume sends no email at all: you're signed in right after sign-up, your address stays unverified, and **Forgot password** can't send a reset link. Its log names only the recipient and subject of each skipped email, never the link. To send email, add `SMTP_HOST`, `SMTP_PORT` (587 for STARTTLS), `SMTP_USER`, `SMTP_PASS` (as a Sealed variable) and `SMTP_FROM`, such as `Resumes <resumes@yourdomain.com>`, to the reactive-resume service and deploy. For a server that only offers TLS on port 465, also add `SMTP_SECURE=true`.",
    },
    {
      q: "How do PDFs get made?",
      a: "Reactive Resume lays out the PDF itself, in your browser or on the server, so there's no Chrome or separate printer service to run. A resume's public link always shows its latest version.",
    },
    {
      q: "Can I use the AI assistant?",
      a: "Yes, with your own provider key. Under **Settings**, add an AI provider such as OpenAI, Anthropic, Google Gemini or any OpenAI-compatible API, and the assistant can rewrite sections, tailor a resume to a job post and draft cover letters. Keys are encrypted with the template's generated `ENCRYPTION_SECRET`, so keep that variable. To give everyone one shared provider instead, set `AI_PROVIDER`, `AI_MODEL` and a Sealed `AI_API_KEY` on the reactive-resume service.",
    },
    {
      q: "Where does Reactive Resume keep my data?",
      a: "Accounts, resumes, cover letters and applications live in the PostgreSQL service. Profile pictures and other uploads go to the `reactive-resume` bucket in the S3 store, which only the app reaches, on your private network. Redis holds rate limits and the assistant's replies while they stream. The reactive-resume service keeps nothing on disk, so it can move between servers. The template generates `AUTH_SECRET`, which signs sessions, and `ENCRYPTION_SECRET` at install.",
    },
    {
      q: "Can I move my resumes from rxresu.me or another instance?",
      a: "Yes. Export each resume as JSON from the other instance, then import it in yours. Reactive Resume also imports JSON Resume files and LinkedIn data exports.",
    },
  ],
  license: "MIT",
  pairsWith: ["stirling-pdf", "documenso", "gotenberg"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 348,
    services: {
      "reactive-resume": 163,
      postgres: 39,
      redis: 7,
      s3: 139,
    },
    diskMb: 17,
  },
};
