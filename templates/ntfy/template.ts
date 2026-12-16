import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["ntfy", "notifications", "push notifications", "pushover-alternative", "gotify-alternative", "alerts", "webhooks"],
  website: "https://ntfy.sh",
  repository: "https://github.com/binwiederhier/ntfy",
  docs: "https://docs.ntfy.sh",
  author: "getployz",
  primaryKeyword: "ntfy docker",
  secondaryKeywords: [
    "self host ntfy",
    "ntfy docker",
    "ntfy docker compose",
    "ntfy hosting",
    "deploy ntfy",
    "self-hosted push notifications",
  ],
  title: "Self-host ntfy with Docker: push notifications from curl",
  summary: "Run your own ntfy server, the open-source Pushover and Gotify alternative: push notifications to your phone or desktop from any script with one HTTP request.",
  about: "ntfy (pronounced \"notify\") sends push notifications to your phone or desktop from anything that can make an HTTP request. A script, a cron job, a backup tool, a CI pipeline or a home server posts a message to a topic with `curl`, and every phone and browser subscribed to that topic gets it instantly. There are official apps for Android and iOS and a web app, and many tools (Uptime Kuma, Home Assistant, Grafana, Healthchecks, Watchtower, Jellyseerr and more) can send to ntfy directly.\n\nHosting it yourself replaces Pushover or a paid ntfy.sh plan: your messages and attachments stay on your server, with no paid plan or daily message quota. This template runs the official ntfy image with its message cache, users and attachments on a volume and your https address as its base URL. A public ntfy is quickly abused, so this one is private from the start: anonymous visitors can't publish or subscribe, and the deploy creates your admin account from the username and password you choose at install. Your apps and scripts send with an access token.",
  replaces: [
    {
      name: "ntfy Pro",
      url: "https://ntfy.sh/#pricing",
      price: "$12 a month for 20,000 messages a day",
    },
    {
      name: "Pushover for Teams",
      url: "https://pushover.net/pricing",
      price: "$5 per user a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "ntfy uses about 20 MB of memory, so the smallest server is plenty. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your ntfy address, shown on the ntfy service in the dashboard. ntfy's web app opens on its sign-in page.",
    "Sign in with the admin username and password you chose at install.",
    "Choose **Subscribe to topic**, enter a topic name such as `alerts`, and choose **Subscribe**.",
    "Open **Account** → **Access tokens** → **Create access token**, and copy the token. Apps and scripts publish with it.",
    "Send a test from any computer: `curl -H \"Authorization: Bearer <token>\" -d \"Hello from my server\" https://<your ntfy address>/alerts`. It appears in the web app at once.",
    "Install the ntfy app on your phone, add your server address with your username and password in the app's settings (**Manage users** on Android, **Users** on iOS), then subscribe to the same topic with **Use another server** and your address.",
  ],
  faqs: [
    {
      q: "Is ntfy free to self-host?",
      a: "Yes. ntfy is open source (Apache 2.0 and GPLv2), and the Android, iOS and web apps are free. Self-hosted, there are no paid tiers or daily message quotas, only ntfy's own configurable defaults such as a 4 KB message size and per-visitor rate limits; you pay only for the server.",
    },
    {
      q: "ntfy or Gotify: which should I pick?",
      a: "Both are open-source push notification servers you send to over HTTP. Gotify has an official Android app but no official iPhone app (third-party iOS clients need an extra companion service), and each sender needs an app token. ntfy has official Android, iPhone and web apps, topics you can publish to with a plain `curl`, attachments, and UnifiedPush support. Pick ntfy if anyone on your team uses an iPhone.",
    },
    {
      q: "How is this different from running ntfy with Docker Compose?",
      a: "It runs the same official `binwiederhier/ntfy` image with the settings ntfy's docs recommend for a private server behind a proxy: your https address as `base-url`, `behind-proxy` on, a persistent message cache, user database and attachments, and `auth-default-access` set to `deny-all`. Ployz adds the https address and certificate, the reverse proxy (which passes ntfy's WebSocket and streaming subscriptions through), the admin account from your install inputs, health checks and volume snapshots, so there's no compose file, server.yml or `ntfy user add` to run.",
    },
    {
      q: "Who can publish or subscribe?",
      a: "Only signed-in users and their access tokens. Anonymous requests get `403 Forbidden` for every topic, because a public ntfy server is quickly used by others to send spam. Your admin account can read and write every topic. There's no Ployz login in front of ntfy, because phones, scripts and other apps must reach it directly with ntfy's own credentials.",
    },
    {
      q: "How do apps and scripts send notifications?",
      a: "Create an access token in the web app under **Account** → **Access tokens**, then send it as `Authorization: Bearer <token>`, or as the password with an empty username in apps that only take a username and password. Tokens work in Uptime Kuma, Home Assistant, Grafana and most other ntfy integrations. You can label each token, give it an expiry and delete it without changing your password.",
    },
    {
      q: "Do instant notifications work on iPhone?",
      a: "Yes. iOS only wakes apps through Apple's push service, and the App Store ntfy app is woken through ntfy.sh. So this template sets `upstream-base-url` to `https://ntfy.sh`: for each message, your server sends ntfy.sh a wake-up containing only the message ID and a hash of the topic address, never the message itself, and the iOS app then fetches the message from your server. Without it, iOS delivers late, often after many minutes. To turn it off, delete `NTFY_UPSTREAM_BASE_URL` on the ntfy service and deploy.",
    },
    {
      q: "Do Android notifications go through Google?",
      a: "No. For a self-hosted server the Android app (from Google Play or F-Droid) keeps its own connection open to your ntfy and receives messages directly. Add your server and account under **Settings** → **Manage users**, then subscribe with **Use another server** and your address.",
    },
    {
      q: "How do I change the admin password?",
      a: "The admin account comes from the `NTFY_ADMIN_USER` and `NTFY_ADMIN_PASSWORD` variables on the ntfy service and is set again on every start, so ntfy's web app shows it as provisioned and can't change its password. Set a new `NTFY_ADMIN_PASSWORD` (8 to 72 bytes) in the dashboard and deploy. Access tokens you created keep working.",
    },
    {
      q: "Can I add more users?",
      a: "ntfy adds extra users and per-topic permissions from its own command line or with password hashes in its config, not from the web app. For most setups, one admin with an access token per app or device is simpler: each token can be labeled and revoked on its own.",
    },
    {
      q: "Can I send attachments and images?",
      a: "Yes. Attachments up to 15 MB each are kept on the `ntfy-data` volume for 3 hours. Publishing one needs a token, but its download link works for anyone who has it, like a private share link, and with the iOS relay on ntfy.sh sees the message IDs those links contain. See the README's Attachments section, which also shows how to turn attachments off. Send a file with `curl -T photo.jpg -H \"Filename: photo.jpg\"` and your token, or attach a URL with the `Attach` header.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the ntfy service in the dashboard and deploy. ntfy's base URL follows the service's main public address, so attachment links and the web app use your domain. Re-add the server in the phone apps with the new address.",
    },
    {
      q: "Where are my messages stored?",
      a: "On the `ntfy-data` volume: the message cache (`cache.db`, messages kept 12 hours so offline phones catch up), the users and tokens (`user.db`) and attachments. Ployz takes volume snapshots, so a redeploy or restart keeps them.",
    },
  ],
  license: "Apache-2.0 OR GPL-2.0-only",
  verified: "2026-12-11",
  pairsWith: ["uptime-kuma", "n8n", "grafana"],
};

import { group, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const start = [
  `case "$NTFY_ADMIN_USER" in "" | *[!a-zA-Z0-9_.+@-]*) echo "Your ntfy admin username may only use letters, numbers and _ . + @ -. Change NTFY_ADMIN_USER on the ntfy service and deploy again." >&2; exit 1;; esac`,
  `n=$(printf %s "$NTFY_ADMIN_PASSWORD" | wc -c); [ "$n" -ge 8 ] && [ "$n" -le 72 ] || { echo "Your ntfy admin password must be 8 to 72 bytes long. Set NTFY_ADMIN_PASSWORD on the ntfy service and deploy again." >&2; exit 1; }`,
  `hash=$(printf "%s\\n%s\\n" "$NTFY_ADMIN_PASSWORD" "$NTFY_ADMIN_PASSWORD" | ntfy user hash 2>/dev/null) || { echo "ntfy couldn't hash the admin password." >&2; exit 1; }`,
  `unset NTFY_ADMIN_PASSWORD`,
  `export NTFY_AUTH_USERS="$NTFY_ADMIN_USER:$hash:admin"`,
  `exec ntfy serve`,
].join("; ");

const app = service("ntfy", {
  image: "binwiederhier/ntfy:v2",
  template: { id: "ntfy", version: 1 },
  startCommand: ["sh", "-c", start],
  replaceEntrypoint: true,
  healthcheck: { path: "/v1/health", timeoutSeconds: 60 },
  public: { port: 80 },
  env: {
    NTFY_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    NTFY_LISTEN_HTTP: ":80",
    NTFY_BEHIND_PROXY: "true",
    NTFY_CACHE_FILE: "/var/lib/ntfy/cache.db",
    NTFY_AUTH_FILE: "/var/lib/ntfy/user.db",
    NTFY_AUTH_DEFAULT_ACCESS: "deny-all",
    NTFY_ENABLE_LOGIN: "true",
    NTFY_REQUIRE_LOGIN: "true",
    NTFY_ATTACHMENT_CACHE_DIR: "/var/lib/ntfy/attachments",
    NTFY_ATTACHMENT_TOTAL_SIZE_LIMIT: "2G",
    NTFY_UPSTREAM_BASE_URL: "https://ntfy.sh",
    NTFY_ADMIN_USER: inputRef("ADMIN_USER"),
    NTFY_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "ntfy",
  version: 1,
  requires: [],
  appVersion: "2",
  name: "ntfy",
  description: "Self-hosted ntfy, the open-source Pushover and Gotify alternative: push notifications to your phone and desktop from any script with curl, private by default.",
  category: "observability",
  icon: "ntfy",
  inputs: [
    input.string("ADMIN_USER", {
      label: "Admin username",
      hint: "Your ntfy sign-in name. Letters, numbers and _ . + @ - only.",
      required: true,
      default: "admin",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 72 bytes (accented letters and emoji count as more than one). You sign in to the web app and the phone apps with it.",
    }),
  ],
  services: [app],
  volumes: [volume("ntfy-data", [{ service: "ntfy", path: "/var/lib/ntfy" }], { sizeGb: 5 })],
  groups: [group("ntfy", ["ntfy"])],
});
