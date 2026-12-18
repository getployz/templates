import type { TemplateMeta } from "../../src/meta.ts";
import { group, service, template, volume } from "../../src/helpers.ts";

const version = 1;

/**
 * Mailpit's web UI and API have no accounts unless given a password file, so the Ployz login gates them. Its SMTP port
 * stays on the private network, where it takes any username and password (or none) so an app that insists on SMTP auth
 * still sends. `SMTP_HOST` and `SMTP_PORT` are exported for other services to reference.
 */
const app = service("mailpit", {
  image: "axllent/mailpit:v1",
  template: { id: "mailpit", version },
  healthcheck: { path: "/readyz", timeoutSeconds: 60 },
  public: {
    port: 8025,
    login: true,
    appAuthOff: "Mailpit's web UI and API have no accounts unless given a password file (MP_UI_AUTH_FILE), which the template doesn't set, so the Ployz login is what keeps it yours.",
  },
  env: {
    MP_DATABASE: "/data/mailpit.db",
    MP_SMTP_AUTH_ACCEPT_ANY: "true",
    MP_SMTP_AUTH_ALLOW_INSECURE: "true",
    SMTP_HOST: { value: "${{ PLOYZ_PRIVATE_DOMAIN }}", exported: true },
    SMTP_PORT: { value: "1025", exported: true },
  },
});

export default template({
  id: "mailpit",
  version,
  requires: ["login"],
  appVersion: "1",
  name: "Mailpit",
  description: "Catches the email your apps send and shows it in a web inbox instead of delivering it, behind your Ployz login.",
  category: "development",
  icon: "mailpit",
  services: [app],
  volumes: [volume("mailpit-data", [{ service: "mailpit", path: "/data" }], { sizeGb: 1 })],
  groups: [group("Mailpit", ["mailpit"])],
});

export const meta: TemplateMeta = {
  tags: ["mailpit", "smtp", "email testing", "mail catcher", "mailhog", "development"],
  website: "https://mailpit.axllent.org",
  repository: "https://github.com/axllent/mailpit",
  docs: "https://mailpit.axllent.org/docs/",
  author: "getployz",
  primaryKeyword: "mailpit docker",
  secondaryKeywords: ["mailpit docker compose", "self host mailpit", "smtp testing server", "fake smtp server", "mailhog alternative", "email testing tool"],
  title: "Self-host Mailpit with Docker, behind your Ployz login",
  summary: "Run Mailpit, the email testing tool, behind your Ployz login: point your apps' SMTP at it and read every email they send in a web inbox, with nothing delivered.",
  about:
    "Mailpit is an email testing tool for developers. It acts as an SMTP server that accepts every email your apps send and keeps it, instead of delivering it, and shows it in a fast web inbox. You see each message as its recipient would, in HTML or plain text, with its headers, attachments and raw source, and Mailpit checks it for HTML that email clients don't support and for broken links. It has a REST API for tests, and it's the maintained successor to MailHog.\n\nThis template runs Mailpit from its official Docker image behind your Ployz login. Its SMTP server stays on your private network, where every service in the environment can send to it by reference: `${{ mailpit.SMTP_HOST }}` on port `${{ mailpit.SMTP_PORT }}`, with any username and password or none. Use it for staging and preview environments, so sign-up, password-reset and notification emails land in one inbox instead of real people's.",
  replaces: [
    { name: "Mailtrap Email Sandbox Basic", url: "https://mailtrap.io/pricing/", price: "$17 a month, or $14 a month billed yearly, for 500 test emails" },
  ],
  minServer: { memoryGb: 1, diskGb: 5 },
  monthlyCost: {
    usd: 0,
    note: "Mailpit needs about 10 MB of memory and a 1 GB volume for the emails it keeps, so it fits on the Server that runs your apps at no extra cost.",
  },
  firstSteps: [
    "Add Mailpit to the environment that runs your apps, from **Create** → **Template** on its canvas, and deploy.",
    "Point an app's email at Mailpit: set its SMTP host to `${{ mailpit.SMTP_HOST }}` and its port to `${{ mailpit.SMTP_PORT }}` in its variables, with TLS off and any username and password, or none. In an app's own mail settings form or install form, type the **Private address** from the mailpit service's **Networking** and port `1025` instead.",
    "Open the address shown on the mailpit service in the dashboard, choose **Continue with Ployz** and sign in as you do to Ployz.",
    "Send an email from your app, such as a sign-up or a test email from its mail settings. It appears in Mailpit's inbox within seconds: open it to read it as its recipient would, with its **Headers**, **Raw** source and **Link Check** tabs, plus **HTML Check** for an HTML email.",
  ],
  faqs: [
    {
      q: "Is Mailpit free?",
      a: "Yes. Mailpit is open source under the MIT license, with no paid edition. You pay only for the server.",
    },
    {
      q: "Does Mailpit deliver the emails it gets?",
      a: "No. Mailpit keeps every email it receives and delivers none of them, which is the point: your apps can send to any address without reaching a real person. It suits staging and preview environments, not production. For real email, give your app an SMTP service such as Resend, Postmark or Amazon SES instead.",
    },
    {
      q: "How do I sign in to Mailpit?",
      a: "With your Ployz account. Mailpit's address asks for your Ployz login first, and Mailpit has no accounts of its own, so there's nothing else to type. Every member of your Ployz organization can read every email Mailpit holds.",
    },
    {
      q: "How do my apps send email to Mailpit?",
      a: "Over SMTP on your private network. Set the app's SMTP host variable to `${{ mailpit.SMTP_HOST }}` and its port to `${{ mailpit.SMTP_PORT }}` (1025), with TLS and STARTTLS off. Mailpit accepts any username and password, or none, so an app that insists on SMTP sign-in still sends. Use your Mailpit service's name in place of `mailpit`. The SMTP port has no public address, so only services on your servers can send to it.",
    },
    {
      q: "How many emails does Mailpit keep?",
      a: "The newest 500, on a 1 GB volume, and it deletes older ones as new ones arrive. They survive a redeploy. To keep more, add `MP_MAX_MESSAGES` with a higher number to the mailpit service, or `MP_MAX_AGE` such as `7d` to keep a week's worth, and deploy. **Delete all** in the inbox clears it.",
    },
    {
      q: "Can my tests read the emails?",
      a: "Yes. Mailpit's REST API lists, searches and reads messages at `/api/v1/` on its private address, which services in the environment reach without signing in, so an end-to-end test running there can fetch a sign-up link. Its public address asks for the Ployz login first.",
    },
    {
      q: "Is Mailpit a replacement for MailHog?",
      a: "Yes. Mailpit was written as a maintained successor to MailHog, which stopped getting releases in 2020. It takes email the same way, on SMTP port 1025, and adds HTML and link checks, tags and a faster web UI.",
    },
  ],
  pairsWith: ["rallly", "documenso", "listmonk"],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 10,
    services: {
      mailpit: 10,
    },
    diskMb: 1,
  },
};
