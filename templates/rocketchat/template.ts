import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["rocketchat", "chat", "slack-alternative", "team-chat", "communication", "mongodb"],
  website: "https://www.rocket.chat",
  repository: "https://github.com/RocketChat/Rocket.Chat",
  docs: "https://docs.rocket.chat",
  author: "getployz",
  primaryKeyword: "rocket.chat self hosted",
  secondaryKeywords: [
    "rocket.chat docker",
    "self hosted slack alternative",
    "rocketchat docker compose",
    "open source team chat",
    "deploy rocket.chat",
  ],
  title: "Self-host Rocket.Chat, the open-source Slack alternative",
  summary: "Run Rocket.Chat, open-source team chat with channels, threads, direct messages and mobile apps, on MongoDB on a server you rent.",
  about: "Rocket.Chat is open-source team chat: public and private channels, threads, direct messages, discussions, file sharing, reactions, search, and desktop and mobile apps. It also has a marketplace of apps and integrations, incoming and outgoing webhooks, and an omnichannel inbox for answering customers from a website chat widget.\n\nIt suits a team that wants a Slack-style workspace on its own server, with its messages and files under its own control. This template runs Rocket.Chat on MongoDB, set up as the replica set Rocket.Chat needs. Messages, settings and uploaded files all live in MongoDB, so the app service keeps no volume.",
  replaces: [
    {
      name: "Slack Pro",
      url: "https://slack.com/pricing",
      price: "$8.75 per user a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Rocket.Chat address, shown on the rocketchat service in the dashboard, once the deploy finishes. Rocket.Chat opens its setup wizard, and whoever fills it in becomes the workspace's admin, so do it right after the deploy.",
    "On **Admin info**, enter your name, a username, your email and a password of at least 14 characters with upper- and lowercase letters, a number and a symbol, then fill in **Organization info**.",
    "On **Register your workspace**, enter your email, accept the terms and choose **Register workspace**. Rocket.Chat Cloud emails you: check that the security code in the email matches the one the wizard shows, then choose **Verify Registration** in the email, and Rocket.Chat opens your workspace. Registering is free and turns on push notifications for the mobile apps.",
    "Choose **Create new** (the **+** at the top of the sidebar) → **Channel**, name it, switch off **Private** so everyone can join, choose **Create** and post your first message.",
    "Add your team under **Manage** → **Workspace** → **Users** → **New user**, or send them your address: anyone can create an account until you turn sign-up off.",
  ],
  faqs: [
    {
      q: "Is self-hosted Rocket.Chat free?",
      a: "Yes. Rocket.Chat is open source under the MIT license, and you pay only for the server. A workspace you register with Rocket.Chat Cloud in the setup wizard runs the free Starter plan, with most paid features for up to 50 users and no time limit. One you don't register runs the free Community plan: core messaging for up to 100 people connected at once. Rocket.Chat sells paid plans for bigger teams.",
    },
    {
      q: "Do I have to register my workspace with Rocket.Chat Cloud?",
      a: "The setup wizard asks for it, and it's free: registering turns on push notifications to the mobile apps, the Marketplace and license updates. To skip it, fill in **Admin info** and **Organization info**, then add the variable `OVERWRITE_SETTING_Show_Setup_Wizard` with the value `completed` on the rocketchat service and deploy. Rocket.Chat then skips the rest of the wizard, and you sign in with the admin account you just made. An unregistered workspace runs the Community plan. You can register later from **Manage** → **Workspace** → **Subscription**.",
    },
    {
      q: "Who can open my Rocket.Chat?",
      a: "Anyone with the address reaches Rocket.Chat's own sign-in. Rocket.Chat keeps its own accounts, and the desktop and mobile apps sign in with them, so there's no Ployz login in front of it. Sign-up is open by default: once your team has joined, set **Manage** → **Workspace** → **Settings** → **Accounts** → **Registration** → **Registration form** to **Disabled** (or **Secret URL**, to share a private sign-up link) and save.",
    },
    {
      q: "Why does Rocket.Chat need a MongoDB replica set?",
      a: "Rocket.Chat watches MongoDB's change streams to push new messages to everyone as they happen, and change streams only exist on a replica set. The template runs MongoDB as a replica set with a single member, which needs no extra servers, and creates the set on MongoDB's first start.",
    },
    {
      q: "Where are my messages and files kept?",
      a: "Everything is in the MongoDB service: users, channels, messages, settings and uploaded files, which Rocket.Chat stores in MongoDB's GridFS. Its data is on the MongoDB service's volume. The rocketchat service keeps nothing on disk, so back up MongoDB and you've backed up the workspace. To keep files in S3 storage instead, change **Manage** → **Workspace** → **Settings** → **File Upload** → **Storage type**.",
    },
    {
      q: "Can I use the desktop and mobile apps?",
      a: "Yes. Install Rocket.Chat from [rocket.chat/download](https://www.rocket.chat/download), the App Store or Google Play, enter your Rocket.Chat address and sign in with your Rocket.Chat account. Push notifications to a phone in the background need the workspace registered with Rocket.Chat Cloud.",
    },
    {
      q: "Why don't password-reset and invite emails arrive?",
      a: "The template doesn't set up email, so Rocket.Chat sends nothing and **Forgot your password?** does nothing; it doesn't write the reset link to its logs either. An admin can set someone's password under **Manage** → **Workspace** → **Users**. To send email, fill in **Manage** → **Workspace** → **Settings** → **Email** → **SMTP** and save; the settings are kept in MongoDB.",
    },
    {
      q: "How do updates work?",
      a: "Rocket.Chat publishes only full version tags, so the rocketchat service runs a fixed release (9.1.0). When a newer release is out, set **Container image** on the rocketchat service to its tag, such as `rocketchat/rocket.chat:9.1.1`, and deploy. Rocket.Chat migrates its database on start, so back up MongoDB before a move to a new major version, and check the release notes for the MongoDB version it needs.",
    },
  ],
  license: "MIT",
  verified: "2026-12-16",
  pairsWith: [
    "n8n",
    "mattermost",
    "uptime-kuma",
  ],
};

import { group, mongodb, service, template } from "../../src/helpers.ts";

const db = mongodb("mongodb", { replicaSet: true });

const app = service("rocketchat", {
  image: "rocketchat/rocket.chat:9.1.0",
  template: { id: "rocketchat", version: 2 },
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    MONGO_URL: `${db.env.MONGO_URL}/rocketchat?directConnection=true&authSource=admin`,
    DEPLOY_METHOD: "docker",
    AUTO_ACCEPT_FINGERPRINT: "true",
  },
});

export default template({
  id: "rocketchat",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "9.1",
  name: "Rocket.Chat",
  description: "Self-hosted Rocket.Chat, the open-source Slack alternative for team chat, on a MongoDB replica set.",
  category: "communication",
  icon: "rocketchat",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Rocket.Chat", ["rocketchat", "mongodb"])],
});
