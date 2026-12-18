import { group, input, inputRef, mysql, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "2.0.3";

/**
 * MySQL, not PostgreSQL: Answer's installer inserts the administrator with id 1, which PostgreSQL's sequence doesn't
 * count, so the first sign-up after it fails on a duplicate key (apache/answer#1703). MySQL's auto-increment skips it.
 */
const db = mysql("mysql", { database: "answer" });

/**
 * With `AUTO_INSTALL` set, `answer init` writes its config file into /data from the DB_* variables and creates the
 * administrator from the install inputs, so the installer's database form, which would ask for the sealed MySQL
 * password, never shows. Once the tables exist, later starts skip the install. The health check reads the site info:
 * `/healthz` also answers while only the installer runs, which redirects this path instead.
 */
const app = service("apache-answer", {
  image: `apache/answer:${VERSION}`,
  template: { id: "apache-answer", version },
  healthcheck: { path: "/answer/api/v1/siteinfo", port: 80, timeoutSeconds: 180 },
  public: { port: 80 },
  env: {
    AUTO_INSTALL: "true",
    DB_TYPE: "mysql",
    DB_HOST: `${db.env.MYSQLHOST}:${db.env.MYSQLPORT}`,
    DB_NAME: db.env.MYSQLDATABASE,
    DB_USERNAME: db.env.MYSQLUSER,
    DB_PASSWORD: db.env.MYSQLPASSWORD,
    LANGUAGE: "en_US",
    SITE_NAME: "Answer",
    SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CONTACT_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_NAME: inputRef("ADMIN_NAME"),
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    EXTERNAL_CONTENT_DISPLAY: "always_display",
    TZ: "UTC",
  },
});

export default template({
  id: "apache-answer",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Apache Answer",
  description: "A Q&A platform for teams and communities, like Stack Overflow: questions, answers, votes, tags, reputation and badges, on MySQL.",
  category: "communication",
  icon: "apache-answer",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Answer with this email. It's also the site's contact address.",
      required: true,
      format: "email",
    }),
    input.string("ADMIN_NAME", {
      label: "Admin username",
      hint: "2 to 30 letters, digits, spaces, dots, dashes or underscores. It's shown on your posts.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9_. -]{2,30}",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 32 characters. You sign in with it, so save it in your password manager.",
      minLength: 8,
      maxLength: 32,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("data", [{ service: "apache-answer", path: "/data" }]), ...db.volumes],
  groups: [group("Apache Answer", ["apache-answer", "mysql"])],
});

export const meta: TemplateMeta = {
  tags: ["apache answer", "answer", "q&a", "question and answer", "stack overflow alternative", "knowledge base", "community", "forum", "mysql"],
  website: "https://answer.apache.org",
  repository: "https://github.com/apache/answer",
  docs: "https://answer.apache.org/docs",
  author: "getployz",
  primaryKeyword: "apache answer self hosted",
  secondaryKeywords: [
    "apache answer docker",
    "self hosted q&a platform",
    "stack overflow alternative self hosted",
    "stack overflow for teams alternative",
    "open source q&a software",
  ],
  title: "Self-host Apache Answer, a Q&A platform like Stack Overflow",
  summary: "Run Apache Answer with MySQL on a server you rent: a Stack Overflow-style Q&A site for your team, product or community, with votes, tags and badges.",
  about:
    "Apache Answer is open-source Q&A software from the Apache Software Foundation. People ask questions, others answer, and votes, accepted answers, reputation and badges bring the best answers to the top, as on Stack Overflow. Tags, search, comments, edits with history, and moderation tools keep a growing knowledge base tidy, and it works as an internal help desk, a product support forum or a public community.\n\nThis template runs Answer on MySQL and sets it up for you: the install form's database step is done, and the administrator account is the email and password you enter at install. Uploaded images and Answer's settings file live on a small volume. Answer keeps its own accounts, so there's no Ployz login in front of it, and it's private or public as you choose in its admin settings.",
  replaces: [
    {
      name: "Stack Overflow for Teams Basic",
      url: "https://stackoverflow.co/teams/pricing/",
      price: "$7.50 a user a month, billed annually",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Answer and MySQL use about 400 MB of memory at rest, so it fits beside your other apps.",
  },
  firstSteps: [
    "Open your Answer address, shown on the apache-answer service in the dashboard, once the deploy finishes, and choose **Log in**. Sign in with the admin email and password you entered at install.",
    "Choose **Admin** in the left sidebar. Under **Advanced** → **General**, set the site name and description, and under **Advanced** → **SMTP**, add your mail server so new members get their confirmation email.",
    "Under **Advanced** → **Login**, choose who can join: leave sign-ups open, allow only email domains you name, or turn off **Allow new registrations** and add people under **Community** → **Users**. Turn on **Login required** under **Advanced** → **Security** to make the whole site private.",
    "Choose **Create** at the top to ask a question. Give it a title, a body and a tag, and choose **Post your question**. Once a member answers, vote the answer up with the arrow beside it and choose **Accept**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Apache Answer free?",
      a: "Yes. Apache Answer is open source under the [Apache-2.0](https://github.com/apache/answer/blob/main/LICENSE) license, with no paid edition and no limit on users or questions. You pay your hosting provider for the server.",
    },
    {
      q: "How do I sign in the first time?",
      a: "With the admin email and password you entered at install. The template creates that account as Answer's administrator on the first start, so there's no setup form. Answer keeps its own accounts, so there's no Ployz login in front of it. If you've lost the password and SMTP is set up, use **Forgot password?** on the sign-in page.",
    },
    {
      q: "Can new members join without email?",
      a: "Not by default: Answer asks each new account to confirm its email, and without SMTP settings it sends nothing, and writes no link to its logs either. Add your mail server under **Admin** → **Advanced** → **SMTP** before you invite people, and send yourself a test email from the same page. Without one, an administrator can activate a waiting member under **Community** → **Users** → **Inactive**, from the menu beside them, or add members with **Add user** on the same page. Turning off **Require email verification** under **Advanced** → **Login** lets later sign-ups in without the email.",
    },
    {
      q: "How do I make it private to my team?",
      a: "Under **Admin** → **Advanced** → **Security**, turn on **Login required**, so only signed-in members can read. Then, under **Advanced** → **Login**, turn off **Allow new registrations** and add people under **Community** → **Users**, or list your company's email domains under **Allowed email domains**.",
    },
    {
      q: "Can people sign in with GitHub, Google or SSO?",
      a: "Yes, through a generic OAuth2 plugin that's already in the image: under **Admin** → **Plugins** → **Installed Plugins**, activate **OAuth2 Basic** and fill in your provider's client ID, secret and URLs. Answer's dedicated GitHub, Google and other connectors are separate plugins that need a custom Answer image.",
    },
    {
      q: "Where is my data stored?",
      a: "Questions, answers, users and settings are in the MySQL service, on the `apache-answer-mysql-data` volume. Uploaded images and avatars, and Answer's config file, are on the `apache-answer-data` volume. Back both up by adding your own S3 bucket in **Organization** → **Backups**: see [Back up volumes](/docs/services/backups).",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add your domain to the apache-answer service in the dashboard and deploy, then set **Site URL** under **Admin** → **Advanced** → **General** to the new address, so links in emails point at it.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: ["discourse", "outline", "mattermost"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 382,
    services: {
      "apache-answer": 169,
      mysql: 213,
    },
    diskMb: 12,
  },
};
