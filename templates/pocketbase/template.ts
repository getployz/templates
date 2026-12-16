import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["pocketbase", "backend", "baas", "firebase-alternative", "sqlite", "realtime", "auth"],
  website: "https://pocketbase.io",
  repository: "https://github.com/pocketbase/pocketbase",
  docs: "https://pocketbase.io/docs/",
  author: "getployz",
  primaryKeyword: "pocketbase self hosted",
  secondaryKeywords: [
    "pocketbase docker",
    "pocketbase hosting",
    "deploy pocketbase",
    "firebase alternative self hosted",
    "supabase alternative",
  ],
  title: "Self-host PocketBase, an open-source backend in one file",
  summary: "Run PocketBase, an open-source backend with a database, auth, file storage, realtime and an admin dashboard, on a server you rent.",
  about: "PocketBase is an open-source backend in one small Go program. It gives your web or mobile app a database (SQLite, with realtime subscriptions), user sign-up and sign-in with email, OAuth2 and one-time codes, file storage with thumbnails, and a REST API with JavaScript and Dart SDKs, all managed from a built-in admin dashboard. You can extend it with JavaScript hooks.\n\nIt suits a solo developer or small team that wants Firebase or Supabase features without a monthly bill or a cluster to run. This template runs PocketBase with its data on a volume and creates your first superuser from the email and password you choose at install, so there's no install link to fish out of the logs: open the dashboard and sign in.",
  replaces: [
    {
      name: "Firebase Blaze",
      url: "https://firebase.google.com/pricing",
      price: "Pay as you go",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 5,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, with room for other apps.",
  },
  firstSteps: [
    "Open your PocketBase address, shown on the pocketbase service in the dashboard, with `/_/` added at the end. That's PocketBase's admin dashboard; the REST API is under `/api/`.",
    "Sign in with the superuser email and password you chose at install.",
    "Choose **New collection**, name it (for example `posts`), add a few fields such as a `title` text field, and choose **Create**. Under **API rules**, unlock the rules you want open to everyone, such as **List/Search** and **View**.",
    "Choose **New record** to add your first record, then read it from your app at `/api/collections/posts/records`, or with the PocketBase JavaScript or Dart SDK pointed at your address.",
  ],
  faqs: [
    {
      q: "Is self-hosted PocketBase free?",
      a: "Yes. PocketBase is open source under the MIT license, with no paid edition and no limits on users, records or requests, so you pay only for the server.",
    },
    {
      q: "Which Docker image does this use?",
      a: "PocketBase doesn't publish an official container image. The template uses `ghcr.io/muchobien/pocketbase`, the most used community image, which downloads the official release binary and checks it against the release's checksums. Its `0.40` tag follows PocketBase 0.40's patch releases.",
    },
    {
      q: "How is the first superuser created?",
      a: "A fresh PocketBase prints a one-time install link in its logs for creating the first superuser. Ployz Cloud can read service logs, so the template creates the superuser from the email and password you choose at install before PocketBase starts, and no link is printed. If PocketBase refuses the email or password, such as a password under 8 characters, the service stops before PocketBase serves anything and its logs say why: fix the variable on the pocketbase service and deploy again. The password is only used that first time: to change it, or the email, open the `_superusers` collection under **System** in PocketBase's sidebar. Changing the install values later does nothing.",
    },
    {
      q: "Who can open my PocketBase?",
      a: "Anyone with the address reaches PocketBase's REST API and its dashboard's sign-in. PocketBase keeps its own accounts and checks every request against each collection's API rules, so there's no Ployz login in front of it. New collections are locked to superusers until you open their rules. The built-in `users` collection lets anyone sign up through the API by default; change its **Create** rule if your app shouldn't allow that.",
    },
    {
      q: "Where is my data kept, and how do I back it up?",
      a: "The SQLite database, uploaded files and PocketBase's own backups are on the `pocketbase-data` volume, mounted at `/pb_data`. PocketBase can make backups for you on a schedule, to the volume or to S3 storage, under **Settings** → **Backups**. To keep uploaded files in S3 storage instead of the volume, set it up under **Settings** → **Files storage**.",
    },
    {
      q: "Can PocketBase run on more than one server?",
      a: "No. PocketBase keeps its data in SQLite on one volume, so it runs as a single service on one server. One PocketBase handles thousands of realtime connections on a small server; it scales up with a bigger server, not out.",
    },
    {
      q: "Why don't verification and password-reset emails arrive?",
      a: "The template doesn't set up email, and PocketBase doesn't write those emails to its logs either. Add your SMTP server under **Settings** → **Mail settings** and send a test email from there. Set **Application URL** under **Settings** → **Application** to your PocketBase address too, so links in emails point to it.",
    },
    {
      q: "How do updates work?",
      a: "The pocketbase service follows the `0.40` tag, so a deploy picks up PocketBase 0.40's patch releases. Before 1.0, PocketBase can change its API between minor versions, so moving to 0.41 is a change of image tag you make yourself after reading its release notes and taking a backup. Don't use PocketBase's own `update` command: the container image is what runs.",
    },
  ],
  license: "MIT",
  verified: "2026-12-16",
  pairsWith: [
    "n8n",
    "seaweedfs",
    "uptime-kuma",
  ],
};

import { group, hex, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const createSuperuser = [
  "set -e",
  "marker=/pb_data/.ployz-superuser-created",
  'if [ ! -f "$marker" ]; then pocketbase superuser create --dir=/pb_data --encryptionEnv=PB_ENCRYPTION_KEY -- "$PB_SUPERUSER_EMAIL" "$PB_SUPERUSER_PASSWORD"; touch "$marker"; fi',
  "exec /usr/local/bin/entrypoint.sh --encryptionEnv=PB_ENCRYPTION_KEY",
].join("\n");

const app = service("pocketbase", {
  image: "ghcr.io/muchobien/pocketbase:0.40",
  template: { id: "pocketbase", version: 1 },
  startCommand: ["sh", "-c", createSuperuser],
  replaceEntrypoint: true,
  healthcheck: { path: "/api/health", timeoutSeconds: 60 },
  public: { port: 8090 },
  env: {
    PORT: "8090",
    PB_ENCRYPTION_KEY: hex(16),
    PB_SUPERUSER_EMAIL: inputRef("ADMIN_EMAIL"),
    PB_SUPERUSER_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "pocketbase",
  version: 1,
  requires: [],
  appVersion: "0.40",
  name: "PocketBase",
  description: "Self-hosted PocketBase, an open-source backend in one file: a database, auth, file storage, realtime and an admin dashboard.",
  category: "development",
  icon: "pocketbase",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Superuser email",
      hint: "You sign in to the PocketBase dashboard with this email. Put your own.",
      required: true,
      default: "owner@example.com",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Superuser password",
      hint: "At least 8 characters. Only used to create the superuser on the first start; change it later in PocketBase.",
    }),
  ],
  services: [app],
  volumes: [volume("pocketbase-data", [{ service: "pocketbase", path: "/pb_data" }])],
  groups: [group("PocketBase", ["pocketbase"])],
});
