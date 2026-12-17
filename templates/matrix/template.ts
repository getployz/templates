import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["matrix", "synapse", "element", "chat", "slack-alternative", "discord-alternative", "federation", "end-to-end-encryption", "postgres"],
  website: "https://matrix.org",
  repository: "https://github.com/element-hq/synapse",
  docs: "https://element-hq.github.io/synapse/latest/",
  author: "getployz",
  primaryKeyword: "matrix synapse self hosted",
  secondaryKeywords: [
    "self host matrix server",
    "synapse docker",
    "element web self hosted",
    "matrix homeserver",
    "self hosted discord alternative",
    "deploy synapse",
  ],
  title: "Self-host Matrix: Synapse and Element, an open Discord and Slack alternative",
  summary: "Run your own Matrix homeserver: Synapse on PostgreSQL, the Element web app and an admin console, with end-to-end encrypted rooms and federation.",
  about: "Matrix is an open network for chat: rooms, direct messages, threads, reactions, file sharing and voice and video calls, end-to-end encrypted by default in private conversations. You run your own homeserver, and your people sign in to it from Element or any other Matrix app on the web, desktop or phone. Homeservers federate, so your users can join rooms and message people on matrix.org and every other Matrix server, the way email works across providers.\n\nIt suits a team, a community or a family that wants Slack- or Discord-style chat without handing its messages to a company. This template runs Synapse, the reference Matrix homeserver, on PostgreSQL, the Element web app pointed at it, and an admin console for accounts, invite tokens and rooms. Your Matrix IDs end in the homeserver's address, and federation works over that https address with no extra port. Everyone signs in with their own Matrix account; strangers can't sign up without an invite token from you.",
  replaces: [
    {
      name: "Slack Pro",
      url: "https://slack.com/pricing",
      price: "$8.75 per user a month",
    },
    {
      name: "Discord",
      url: "https://discord.com/nitro",
      price: "Free, or $9.99 a month for Nitro",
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
    "Open your Element address, shown on the matrix-element service in the dashboard, once the deploy finishes. The matrix service's own address is your homeserver, which Element already points at.",
    "Choose **Sign in** and sign in with the **Admin username** and **Admin password** you chose at install. Your Matrix ID is `@username:` followed by the matrix service's address. When Element asks you to **Back up your chats**, choose **Create recovery key** and keep the key somewhere safe, or **Not now**.",
    "Choose **+** → **New room**, name it, choose **Create room** and send your first message. Rooms are end-to-end encrypted by default.",
    "Invite your team. Sign-up needs an invite token: open the matrix-admin address, sign in with the same admin username and password, go to **Registration tokens** → **Create**, set **Uses allowed** and **Save**. Each person chooses **Create account** in Element and enters the token. Then invite them to your room by their Matrix ID.",
  ],
  faqs: [
    {
      q: "Is self-hosted Matrix free?",
      a: "Yes. Synapse and Element Web are open source under the AGPL-3.0 (Element also sells commercial licenses), and the Ketesa admin console under Apache 2.0, so you pay only for the server. There are no per-user fees or user limits.",
    },
    {
      q: "What are Synapse, Element and Matrix?",
      a: "Matrix is the open chat protocol. Synapse is the homeserver: it keeps your accounts, rooms and messages and talks to other Matrix servers. Element is the app people chat in, on the web, desktop and phones. This template runs all three: the matrix service is Synapse, matrix-element is Element Web, and matrix-admin is Ketesa, an admin console for Synapse.",
    },
    {
      q: "How do I get the first admin account?",
      a: "The template creates it on Synapse's first start from the **Admin username** and **Admin password** you choose at install, using Synapse's registration secret, which the template generates and keeps sealed. Sign in to Element and to the admin console with it. If Synapse refuses the username, such as one starting with `_`, the matrix service stops and its logs say why: fix `SYNAPSE_ADMIN_USER` on the matrix service and deploy again. Once the account exists, the template never creates it again, so changing the install values later does nothing: change the password in Element under **Settings** → **Account**.",
    },
    {
      q: "How do other people join?",
      a: "Sign-up is closed unless someone has an invite token, so strangers can't make accounts on your server. Create a token in the admin console under **Registration tokens** → **Create**, with **Uses allowed** set to how many people may use it, and send it to them. They choose **Create account** in Element, pick a username and password, and enter the token. You can also create accounts directly under **Users** → **Create**.",
    },
    {
      q: "Does federation work? Can I talk to people on matrix.org?",
      a: "Yes. Synapse federates over the matrix service's https address on port 443: it answers `/.well-known/matrix/server` there, so other servers don't need port 8448. Your users can join rooms on matrix.org and other servers, and people there can message `@you:` your server's address. We checked a deploy with matrix.org's federation tester. To keep your server to yourselves, add `federation_domain_whitelist: []` to `homeserver.yaml` in the matrix-synapse-config config and deploy.",
    },
    {
      q: "Can I use my own domain for Matrix IDs?",
      a: "Your Matrix IDs end in the matrix service's address when Synapse first starts, and Synapse can never change it afterwards, because every account and room is named after it. To get IDs like `@you:chat.example.com`, choose **Custom domain** for the matrix service when you install the template and point that name's DNS at your server. A domain added later still works as another address for the server and for Element, but IDs keep the original name.",
    },
    {
      q: "Are messages end-to-end encrypted?",
      a: "Direct messages and private rooms are end-to-end encrypted by default in Element, so the server stores only ciphertext for them. Set up a recovery key in Element when it asks, or a new device can't read older encrypted messages. Public rooms aren't encrypted.",
    },
    {
      q: "Who can open my Matrix server?",
      a: "Anyone with the addresses reaches Element's and the admin console's sign-in pages, and other Matrix servers reach Synapse. Synapse keeps its own accounts, and Element, the mobile apps and other servers all sign in to it with Matrix credentials, so there's no Ployz login in front of it. Only server admins can use the admin console.",
    },
    {
      q: "Do the desktop and mobile apps work?",
      a: "Yes. Install Element (or any Matrix app) from element.io, the App Store or Google Play, choose **Edit** next to the homeserver when you sign in, enter the matrix service's address, and sign in with your Matrix account.",
    },
    {
      q: "Where are my messages and files kept?",
      a: "Accounts, rooms and messages are in the matrix-postgres service, created with the `C` collation Synapse requires. Uploaded files and images, and the server's signing key, are on the matrix-data volume. Back up both. Keep the signing key: other servers know your server by it.",
    },
    {
      q: "Why don't password-reset emails arrive?",
      a: "The template doesn't set up email, so Synapse turns password reset by email off and **Forgot password?** in Element says so; nothing is written to the logs. A server admin can set a new password for anyone in the admin console under **Users**. To send email, add an `email` section to `homeserver.yaml` in the matrix-synapse-config config and deploy.",
    },
    {
      q: "Do voice and video calls work?",
      a: "One-to-one voice and video calls in Element connect the two devices directly over WebRTC, which works on most networks. The template runs no TURN relay, so a call between two strict networks can fail to connect. Group calls need Element Call and a LiveKit server, which this template doesn't run.",
    },
    {
      q: "How do updates work?",
      a: "Element publishes Synapse and Element Web only as full version tags, so the matrix and matrix-element services run fixed releases (Synapse 1.167.0, Element Web 1.12.37). Both ship about every two weeks. To update, set **Container image** on the service to the newer tag, such as `ghcr.io/element-hq/synapse:v1.168.0`, and deploy. Synapse migrates its database on start, so back up matrix-postgres first. The admin console follows Ketesa's `v1` tag."
    }
  ],
  license: "AGPL-3.0-only OR LicenseRef-Element-Commercial",
  verified: "2026-12-16",
  pairsWith: ["mattermost", "rocketchat", "uptime-kuma"],
};

import { config, group, hex, input, inputRef, postgres, ref, service, template, volume } from "../../src/helpers.ts";

const version = 3;
const homeserver = "https://${{ matrix.PLOYZ_PUBLIC_DOMAIN }}";

const db = postgres("postgres", { database: "synapse", locale: "C" });

const homeserverYaml = `listeners:
  - port: 8008
    bind_addresses: ["0.0.0.0"]
    type: http
    tls: false
    x_forwarded: true
    resources:
      - names: [client, federation]
        compress: false
database:
  name: psycopg2
  args:
    cp_min: 5
    cp_max: 10
media_store_path: /data/media_store
signing_key_path: /data/signing.key
max_upload_size: 50M
report_stats: false
enable_registration: true
registration_requires_token: true
serve_server_wellknown: true
trusted_key_servers:
  - server_name: matrix.org
suppress_key_server_warning: true
`;

const start = [
  "set -e",
  '[ -s /data/server_name ] || printf "%s" "$SYNAPSE_SERVER_NAME" > /data/server_name',
  "chown 991:991 /data",
  "umask 077",
  "rm -f /tmp/ployz.yaml",
  "cat > /tmp/ployz.yaml <<YAML",
  'server_name: "$(cat /data/server_name)"',
  'public_baseurl: "$SYNAPSE_PUBLIC_BASEURL"',
  'registration_shared_secret: "$SYNAPSE_REGISTRATION_SHARED_SECRET"',
  'macaroon_secret_key: "$SYNAPSE_MACAROON_SECRET_KEY"',
  'form_secret: "$SYNAPSE_FORM_SECRET"',
  "YAML",
  "chown 991:991 /tmp/ployz.yaml",
  "/start.py run --config-path /etc/synapse/homeserver.yaml --config-path /tmp/ployz.yaml &",
  "pid=$!",
  "trap 'kill -TERM $pid' TERM INT",
  "until curl -fs -o /dev/null http://127.0.0.1:8008/health; do kill -0 $pid 2>/dev/null || wait $pid; sleep 1; done",
  "if [ ! -f /data/.ployz-admin-created ]; then",
  'printf "%s" "$SYNAPSE_ADMIN_PASSWORD" | register_new_matrix_user -c /tmp/ployz.yaml --user="$SYNAPSE_ADMIN_USER" --password-file /dev/stdin --admin --exists-ok http://127.0.0.1:8008 || { echo "Could not create the admin account $SYNAPSE_ADMIN_USER. Fix SYNAPSE_ADMIN_USER or SYNAPSE_ADMIN_PASSWORD on the matrix service and deploy again."; kill -TERM $pid; wait $pid; exit 1; }',
  "touch /data/.ployz-admin-created",
  "fi",
  "wait $pid",
].join("\n");

const synapse = service("matrix", {
  image: "ghcr.io/element-hq/synapse:v1.167.0",
  template: { id: "matrix", version },
  startCommand: ["sh", "-c", start],
  replaceEntrypoint: true,
  healthcheck: { path: "/health", port: 8008, timeoutSeconds: 300 },
  public: { port: 8008 },
  env: {
    SYNAPSE_SERVER_NAME: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    SYNAPSE_PUBLIC_BASEURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    SYNAPSE_REGISTRATION_SHARED_SECRET: hex(32),
    SYNAPSE_MACAROON_SECRET_KEY: hex(32),
    SYNAPSE_FORM_SECRET: hex(32),
    SYNAPSE_ADMIN_USER: inputRef("ADMIN_USER"),
    SYNAPSE_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    PGHOST: db.env.PGHOST,
    PGPORT: db.env.PGPORT,
    PGUSER: db.env.PGUSER,
    PGPASSWORD: db.env.PGPASSWORD,
    PGDATABASE: db.env.PGDATABASE,
  },
});

const elementConfig = JSON.stringify(
  {
    default_server_config: { "m.homeserver": { base_url: homeserver } },
    disable_custom_urls: false,
    disable_guests: true,
    disable_3pid_login: true,
    brand: "Element",
    show_labs_settings: false,
    default_theme: "light",
  },
  null,
  2,
);

const element = service("element", {
  image: "ghcr.io/element-hq/element-web:v1.12.37",
  startCommand: [
    "sh",
    "-c",
    "/docker-entrypoint.sh nginx -t && cp /etc/element/config.json /tmp/element-web-config/config.json && exec nginx -g 'daemon off;'",
  ],
  replaceEntrypoint: true,
  healthcheck: { path: "/config.json", port: 8080, timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    ELEMENT_WEB_PORT: "8080",
  },
});

const admin = service("admin", {
  image: "ghcr.io/etkecc/ketesa:v1",
  startCommand: ["sh", "-c", "cp /etc/ketesa/config.json /var/public/config.json && exec static-web-server"],
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
  },
});

export default template({
  id: "matrix",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.167",
  name: "Matrix",
  description: "A self-hosted Matrix homeserver: Synapse on PostgreSQL, with the Element web app and an admin console.",
  category: "communication",
  icon: "matrix",
  inputs: [
    input.string("ADMIN_USER", {
      label: "Admin username",
      hint: "Your Matrix username: lowercase letters, digits and . _ = - /, not starting with _ and not only digits. Your Matrix ID becomes @username:your-matrix-address.",
      required: true,
      default: "admin",
      pattern: "[a-z.=/-][a-z0-9._=/-]*|[0-9]+[a-z._=/-][a-z0-9._=/-]*",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to Element and the admin console with it. Only used to create the account on the first start; change it later in Element.",
    }),
  ],
  services: [synapse, element, admin, db.service],
  volumes: [volume("matrix-data", [{ service: "matrix", path: "/data" }], { sizeGb: 10 }), ...db.volumes],
  configs: [
    config("synapse-config", [{ name: "homeserver.yaml", content: homeserverYaml }], [{ service: "matrix", path: "/etc/synapse" }]),
    config("element-config", [{ name: "config.json", content: elementConfig }], [{ service: "element", path: "/etc/element" }]),
    config("admin-config", [{ name: "config.json", content: JSON.stringify({ restrictBaseUrl: homeserver }, null, 2) }], [{ service: "admin", path: "/etc/ketesa" }]),
  ],
  groups: [group("Matrix", ["matrix", "element", "admin", "postgres"])],
});
