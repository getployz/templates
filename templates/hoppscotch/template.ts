import { group, postgres, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["hoppscotch", "api client", "api testing", "rest", "graphql", "websocket", "postman alternative", "postgres"],
  website: "https://hoppscotch.com",
  repository: "https://github.com/hoppscotch/hoppscotch",
  docs: "https://docs.hoppscotch.io/documentation/self-host/getting-started",
  author: "getployz",
  primaryKeyword: "hoppscotch self hosted",
  secondaryKeywords: [
    "self host hoppscotch",
    "hoppscotch docker",
    "hoppscotch community edition",
    "deploy hoppscotch",
    "postman alternative self hosted",
    "open source api client",
  ],
  title: "Self-host Hoppscotch, the open-source Postman alternative",
  summary: "Run Hoppscotch Community Edition on PostgreSQL on a server you rent: an API client with team workspaces, shared collections and an admin dashboard.",
  about:
    "Hoppscotch is an open-source API client, a lighter alternative to Postman and Insomnia that runs in your browser. You build and send REST, GraphQL, WebSocket, Server-Sent Events, MQTT and Socket.IO requests, save them in collections, switch between environments, and write pre-request scripts and tests.\n\nSelf-hosting it suits teams that want their collections, environments and history on their own server instead of a vendor's cloud. This template runs the Community Edition's all-in-one image on one https address, the web app at `/`, the admin dashboard at `/admin` and the backend at `/backend`, with PostgreSQL for accounts, workspaces and collections. Hoppscotch has no passwords: on the first visit to the admin dashboard you pick how people sign in, with email links through your SMTP server or with GitHub, Google or Microsoft.",
  replaces: [
    {
      name: "Postman Team",
      url: "https://www.postman.com/pricing/",
      price: "$19 a user a month, billed annually",
    },
    {
      name: "Hoppscotch Cloud Organization",
      url: "https://hoppscotch.com/pricing",
      price: "$6 a user a month, billed annually",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Hoppscotch address, shown on the hoppscotch service in the dashboard, and add `/admin` to it. The first visit opens Hoppscotch's setup.",
    "Pick how people sign in, then choose **Add Auth Configurations**. **SMTP** emails sign-in links: tick **Use Custom SMTP Configurations** and enter your mail server's host, port and sender address, plus its username and password if it needs them. **OAuth** signs people in with GitHub, Google or Microsoft: create an OAuth app with the callback URL the form shows and paste its client ID and secret. Choose **Save Auth Config**; Hoppscotch restarts in about 30 seconds.",
    "Sign in to the admin dashboard with that method, such as **Send magic link** and the link in your email. The first account becomes the admin. Choose your data-sharing settings and **Continue to Dashboard**.",
    "Open your Hoppscotch address; the same browser is already signed in. Under **Collections**, choose **Add new** and name a collection. Enter a request such as `GET https://echo.hoppscotch.io`, **Save** it into the collection and choose **Send**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Hoppscotch free?",
      a: "Yes. The Community Edition is open source under the [MIT License](https://github.com/hoppscotch/hoppscotch/blob/main/LICENSE), with personal and team workspaces, shared collections and environments, and the admin dashboard, and no user limit. Hoppscotch sells an Enterprise Edition with SSO and audit logs. You pay your hosting provider for the server.",
    },
    {
      q: "Why does Hoppscotch need SMTP or an OAuth app?",
      a: "Hoppscotch has no passwords. People sign in with a link it emails them or with a GitHub, Google or Microsoft account, so it needs at least one of those before anyone can sign in. You enter them on the setup form at `/admin` on the first visit, and change them later under **Settings** in the admin dashboard. Any SMTP service works, such as Resend, Brevo, Postmark, Mailgun or Amazon SES. Hoppscotch keeps these settings in PostgreSQL, encrypted with the `DATA_ENCRYPTION_KEY` the template generated, so they survive redeploys.",
    },
    {
      q: "Who becomes the admin, and who can sign in?",
      a: "The first person to sign in becomes the admin. Until then, the setup form at `/admin` is open to anyone who finds the address, as with n8n's owner form, so finish the setup and sign in right after the first deploy. After that, only an admin can change the sign-in settings. The Community Edition has no sign-up switch: anyone who can sign in through your providers gets an account, which means anyone with an email address when **SMTP** is on. A new account sees only its own personal workspace and the team workspaces it's invited to. Invite teammates and remove accounts under **Users** in the admin dashboard; to keep strangers out entirely, use only an OAuth provider you control, such as a Microsoft tenant.",
    },
    {
      q: "Why don't my requests reach some APIs from the browser?",
      a: "The web app sends requests from your browser, so an API that doesn't allow cross-origin requests blocks them. Pick another interceptor in **Settings** → **Interceptor**: the **Hoppscotch Browser Extension** sends requests from the extension, the **Hoppscotch Agent** sends them from a small app on your computer, and **Proxy** sends them through `proxy.hoppscotch.io`, Hoppscotch's public proxy, which sees the requests it relays and can't reach APIs on your private network. For a private API, use the agent.",
    },
    {
      q: "Can I use the Hoppscotch desktop app?",
      a: "Yes, after one change. The template runs Hoppscotch with subpath access on, which the desktop app needs, but the app's origin is built from your address, so add it yourself: on the hoppscotch service in the dashboard, append `,app://<host>,http://app.<host>` to `WHITELISTED_ORIGINS`, where `<host>` is your address with dots and hyphens turned into underscores (`app://hoppscotch_example_com` for `hoppscotch.example.com`), and deploy. Then choose **Add an instance** in the desktop app and enter your address.",
    },
    {
      q: "Where is my data stored?",
      a: "Accounts, workspaces, collections, environments, history and the admin settings live in PostgreSQL, on the postgres service's volume. The hoppscotch service keeps no volume, so it can move between servers. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add your domain to the hoppscotch service in the dashboard and deploy. Hoppscotch reads its address when it starts, so its links, sign-in emails and the admin dashboard use your domain from then on. If you sign in with an OAuth app, add the new callback URL to it too.",
    },
    {
      q: "How do I update Hoppscotch?",
      a: "Hoppscotch publishes only full release tags such as `2026.11.1`, so the template pins one. Change the hoppscotch service's image to a newer release in the dashboard and deploy. Each deploy runs Hoppscotch's database migrations before the new version starts.",
    },
  ],
  license: "MIT",
  verified: "2026-12-16",
  pairsWith: ["n8n", "gitea", "uptime-kuma"],
};

const db = postgres("postgres", { database: "hoppscotch" });

const url = "https://${{ PLOYZ_PUBLIC_DOMAIN }}";

const app = service("hoppscotch", {
  image: "hoppscotch/hoppscotch:2026.11.1",
  template: { id: "hoppscotch", version: 1 },
  preDeployCommand: ["pnpm", "exec", "prisma", "migrate", "deploy"],
  healthcheck: { command: ["curl", "-fsS", "-o", "/dev/null", "http://localhost/backend/ping"], timeoutSeconds: 180 },
  public: { port: 80 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    DATA_ENCRYPTION_KEY: secret(32),
    ENABLE_SUBPATH_BASED_ACCESS: "true",
    TRUST_PROXY: "true",
    WHITELISTED_ORIGINS: `${url},${url}/admin,app://localhost_3200,app://hoppscotch`,
    VITE_BASE_URL: url,
    VITE_SHORTCODE_BASE_URL: url,
    VITE_ADMIN_URL: `${url}/admin`,
    VITE_BACKEND_GQL_URL: `${url}/backend/graphql`,
    VITE_BACKEND_WS_URL: "wss://${{ PLOYZ_PUBLIC_DOMAIN }}/backend/graphql",
    VITE_BACKEND_API_URL: `${url}/backend/v1`,
  },
});

export default template({
  id: "hoppscotch",
  version: 1,
  appVersion: "2026.11",
  name: "Hoppscotch",
  description: "Open-source API client, an alternative to Postman: REST, GraphQL and realtime requests, team workspaces and an admin dashboard, on PostgreSQL.",
  category: "development",
  icon: "hoppscotch",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Hoppscotch", ["hoppscotch", "postgres"])],
});
