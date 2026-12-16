import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mattermost", "chat", "team chat", "slack alternative", "messaging", "postgres", "s3"],
  website: "https://mattermost.com",
  repository: "https://github.com/mattermost/mattermost",
  docs: "https://docs.mattermost.com/deployment-guide/server/deploy-containers.html",
  author: "getployz",
  primaryKeyword: "mattermost self hosted",
  secondaryKeywords: [
    "self host mattermost",
    "mattermost docker",
    "mattermost docker compose",
    "mattermost hosting",
    "deploy mattermost",
    "self-hosted slack alternative",
  ],
  title: "Self-hosted Mattermost: an open-source Slack alternative",
  summary: "Run Mattermost Team Edition, the open-source Slack alternative, from its official Docker image with PostgreSQL and S3 storage on your own server.",
  about: "Mattermost is open-source team chat in the spirit of Slack: teams, public and private channels, direct and group messages, threads, file sharing, search, emoji reactions, integrations and webhooks, with desktop apps for Windows, macOS and Linux and mobile apps for iOS and Android. Teams pick it when chat history should stay on their own server.\n\nThis template runs Mattermost Team Edition, the free build, on its 11.7 Extended Support Release line, with PostgreSQL for messages and settings and a private S3 store for uploaded files. Mattermost keeps its configuration in the database, so the app service has no volume. The first account you create becomes the system admin; after that, people join with an invite.",
  replaces: [
    {
      name: "Slack Pro",
      url: "https://slack.com/pricing",
      price: "$8.75 per user a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Mattermost address, shown on the mattermost service in the dashboard, once the deploy finishes.",
    "Mattermost opens on **Create your account**. Enter your email, a username and a password, tick the policy box and choose **Create account**. The first account on a new Mattermost becomes its system admin, so do this before you share the address.",
    "Name your organization to create your first team, choose **Skip** on the tools step and **Finish setup** on the invite step, and you land in the team's **Town Square** channel.",
    "Create a channel with **+** → **Create new channel**, post a message, and invite your team from the team menu → **Invite People**. Sign-up is closed, so people join with the invite link.",
    "Install the Mattermost desktop or mobile app and connect it to the same address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mattermost free?",
      a: "Yes. This template runs Mattermost Team Edition, Mattermost's free build, so you pay only for the server. Since version 11 it allows up to 250 active accounts and has no SSO; bigger teams and SAML or OpenID sign-in need Mattermost's licensed editions, which use a different image. The source code is open under AGPLv3 and Apache 2.0.",
    },
    {
      q: "Mattermost or Slack: which should I pick?",
      a: "Mattermost works much like Slack: channels, threads, direct messages, desktop and mobile apps, webhooks and bots. Slack is hosted only, its paid plans charge per user, keeps your messages on its servers and has the biggest app directory. Mattermost runs on your server, so your messages stay on disks you own and Team Edition costs nothing per user. Pick Mattermost when owning your team's chat matters more than Slack's integrations.",
    },
    {
      q: "How is this different from Mattermost's Docker Compose setup?",
      a: "It runs the same official `mattermost-team-edition` image and PostgreSQL as Mattermost's `docker` repository, without the `.env` file, bind mounts or nginx. Ployz gives it an https address with WebSockets passed through, generates the database and S3 credentials, keeps Mattermost's configuration in PostgreSQL so System Console changes survive redeploys, and stores uploaded files in a private S3 store instead of a folder on the server.",
    },
    {
      q: "Who can sign up?",
      a: "Only the first account is open: whoever signs up first on a new Mattermost becomes the system admin, so do it right after the deploy. After that Mattermost refuses sign-ups without an invite. Share an invite link from the team menu → **Invite People**. To let anyone with the address sign up, turn on **System Console** → **Authentication** → **Signup** → **Enable Open Server**.",
    },
    {
      q: "Do the desktop and mobile apps work?",
      a: "Yes. Install Mattermost from mattermost.com/apps, the App Store or Google Play, enter your Mattermost address as the server URL, and sign in with your Mattermost account. Messages arrive live over the same https address while the app is open. Push notifications to a phone in the background start switched off: under **System Console** → **Environment** → **Push Notification Server**, set **Enable Push Notifications** to **Use TPNS connection to send notifications to iOS and Android apps**, Mattermost's free test push service, and save. There's no Ployz login in front of Mattermost, because the apps sign in with Mattermost accounts.",
    },
    {
      q: "Which Mattermost version does it run?",
      a: "Mattermost 11.7, the current Extended Support Release, which gets security and bug fixes until May 2027. Mattermost's monthly feature releases get fixes for only three months each, so the template follows the support release. When a newer 11.7 patch ships, the mattermost service in the dashboard shows **Newer image**; choose **Update** and deploy to move to it. A **Redeploy** keeps the image it ran.",
    },
    {
      q: "Where are my messages and files stored?",
      a: "Messages, users, channels and Mattermost's settings are in the mattermost-postgres service. Uploaded files, images, profile pictures and installed plugins are in the private mattermost-s3 service. Mattermost serves every file through its own address and checks who may see it, so the S3 store has no public address. The mattermost service itself keeps nothing on disk.",
    },
    {
      q: "Why don't emails arrive, and how do I reset a password?",
      a: "The template doesn't set up email, so Mattermost sends no notification emails or email invites, and **Forgot password** fails. A system admin can reset anyone's password under **System Console** → **User Management** → **Users**, from the menu in the user's **Actions** column → **Reset password**. To send email, fill in **System Console** → **Environment** → **SMTP** and choose **Test Connection**; the settings are saved in the database.",
    },
    {
      q: "Do voice calls work?",
      a: "No. Mattermost's Calls plugin sends audio over port 8443 (UDP, or TCP as a fallback), and this template exposes only the https address, so calls don't connect. Chat, threads, file sharing, reactions and integrations all work over https.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the mattermost service in the dashboard and point its DNS at your server, then deploy. Mattermost's Site URL follows the service's public address, so links in notifications and invites use the new domain. Enter the new address in the desktop and mobile apps.",
    },
  ],
  license: "MIT",
  verified: "2026-12-11",
  pairsWith: ["n8n", "gitea", "uptime-kuma"],
};

import { group, postgres, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "mattermost", user: "mattermost" });
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "mattermost" });

const dataSource = `postgres://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}?connect_timeout=10`;

const app = service("mattermost", {
  image: "mattermost/mattermost-team-edition:11.7",
  template: { id: "mattermost", version: 3 },
  healthcheck: { path: "/api/v4/system/ping", timeoutSeconds: 300 },
  public: { port: 8065 },
  env: {
    MM_CONFIG: dataSource,
    MM_SQLSETTINGS_DRIVERNAME: "postgres",
    MM_SQLSETTINGS_DATASOURCE: dataSource,
    MM_SERVICESETTINGS_SITEURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    MM_FILESETTINGS_DRIVERNAME: "amazons3",
    MM_FILESETTINGS_AMAZONS3ENDPOINT: `${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}:8333`,
    MM_FILESETTINGS_AMAZONS3SSL: "false",
    MM_FILESETTINGS_AMAZONS3REGION: s3.env.S3_REGION,
    MM_FILESETTINGS_AMAZONS3BUCKET: "mattermost",
    MM_FILESETTINGS_AMAZONS3ACCESSKEYID: s3.env.S3_ACCESS_KEY_ID,
    MM_FILESETTINGS_AMAZONS3SECRETACCESSKEY: s3.env.S3_SECRET_ACCESS_KEY,
    MM_LOGSETTINGS_CONSOLELEVEL: "INFO",
    MM_LOGSETTINGS_ENABLEFILE: "false",
  },
});

export default template({
  id: "mattermost",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "11.7",
  name: "Mattermost",
  description: "Self-hosted Mattermost, the open-source Slack alternative for team chat, on PostgreSQL with file uploads in S3 storage.",
  category: "communication",
  icon: "mattermost",
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("Mattermost", ["mattermost", "postgres", "s3"])],
});
