import type { TemplateMeta } from "../../src/meta.ts";
import { base64, group, postgres, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "pocketid" });

const app = service("pocket-id", {
  image: "pocketid/pocket-id:v3",
  template: { id: "pocket-id", version },
  healthcheck: { path: "/healthz", timeoutSeconds: 120 },
  public: { port: 1411 },
  env: {
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ENCRYPTION_KEY: base64(33),
    DB_CONNECTION_STRING: db.env.DATABASE_URL,
    FILE_BACKEND: "database",
    HA_ENABLED: "true",
    TRUST_PROXY: "true",
  },
});

export default template({
  id: "pocket-id",
  version,
  appVersion: "3",
  name: "Pocket ID",
  description: "A simple OpenID Connect provider that signs people in with passkeys instead of passwords, on PostgreSQL.",
  category: "security",
  icon: "pocket-id",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Pocket ID", ["pocket-id", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["pocket id", "pocket-id", "oidc", "passkeys", "sso", "identity", "authentication", "webauthn", "postgres"],
  website: "https://pocket-id.org",
  repository: "https://github.com/pocket-id/pocket-id",
  docs: "https://pocket-id.org/docs",
  author: "getployz",
  primaryKeyword: "pocket id self hosted",
  secondaryKeywords: ["pocket id docker", "self host pocket id", "deploy pocket id", "passkey oidc provider", "self hosted passkey login"],
  title: "Self-host Pocket ID, passkey sign-in for your apps",
  summary: "Run Pocket ID on your own server with PostgreSQL: one passkey signs you and your users in to every app that speaks OpenID Connect, with no passwords to manage.",
  about:
    "Pocket ID is a small, open-source OpenID Connect provider that signs people in with passkeys only: Face ID, Touch ID, Windows Hello, a phone or a security key, with no passwords at all. Point your self-hosted apps at it, such as Immich, Grafana, Nextcloud, Outline, Paperless-ngx or anything else with a \"Sign in with OIDC\" setting, and you and your users sign in to all of them with one passkey. It has users and groups, per-app access by group, custom claims, an audit log of sign-ins, and optional email login codes, LDAP sync and SCIM.\n\nThis template runs Pocket ID's official image on PostgreSQL, with uploads such as logos and profile pictures kept in the database too, so the Pocket ID service keeps nothing on disk and can move between servers. Its address comes from your Ployz service, with HTTPS, which passkeys need, and its encryption key is made at install.",
  replaces: [
    { name: "Auth0 Essentials", url: "https://auth0.com/pricing", price: "from $35 a month" },
    { name: "Okta Workforce Identity SSO", url: "https://www.okta.com/pricing/", price: "$6 a user a month" },
  ],
  minServer: { memoryGb: 1, diskGb: 10 },
  monthlyCost: {
    usd: 5,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pocket ID and its database fit on much less, so it can share a server with the apps it signs people in to.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the **pocket-id** service in the dashboard. It opens **Set up Pocket ID**.",
    "Enter a username and email address and choose **Create admin account**. The first person to open the address becomes the admin, so do this right after the deploy. Pick any optional features you want, or none, and choose **Continue**.",
    "On **Add a passkey**, choose **Add passkey** and confirm with Face ID, Touch ID, Windows Hello, your phone or a security key. Pocket ID has no password, so this passkey is how you sign in from now on.",
    "Open **Administration** → **OIDC Clients** → **Add OIDC Client**, name it after your app, add its callback URL and choose **Save**. Pocket ID shows the client ID and client secret: put them in your app with the issuer `https://<your Pocket ID address>`, then sign in to your app with your passkey.",
  ],
  faqs: [
    {
      q: "Who becomes the admin?",
      a: "Whoever opens the pocket-id service's address first. A new Pocket ID has no users and no default login; it opens on **Set up Pocket ID**, and the first account made there is the admin. Create yours right after the deploy finishes, before you share the address.",
    },
    {
      q: "Is there really no password?",
      a: "Yes. Pocket ID signs people in only with passkeys, which live on a phone, a laptop, a password manager or a security key. Add a second passkey under **My account** → **Passkeys** on another device, so losing one doesn't lock you out. Admins can make a one-time login link for any user under **Administration** → **Users**, which is how a user with a new phone gets back in. With email set up, people can also sign in with a code sent to them.",
    },
    {
      q: "How do I connect an app?",
      a: "Under **Administration** → **OIDC Clients**, choose **Add OIDC Client**, give it a name and your app's callback URL, and save. Copy the client ID and secret into your app's OpenID Connect settings, with the issuer `https://<your Pocket ID address>`; apps that ask for each endpoint find them at `/.well-known/openid-configuration`. To let only some people in, add them to a group under **User Groups** and pick it under the client's **Allowed User Groups**. Pocket ID's docs have guides for many apps.",
    },
    {
      q: "How do I add people?",
      a: "Under **Administration** → **Users**, choose **Add User** and give a username and email. Then make them a login link with **Login Code** in the user's menu and send it to them; they open it and add their own passkey. With email set up you can send the link straight from Pocket ID, or turn on self sign-up under **Application Configuration**.",
    },
    {
      q: "How do I set up email?",
      a: "Open **Administration** → **Application Configuration** → **Email**, enter your SMTP server's host, port, username, password and sender address, and send a test email. Then turn on the emails you want, such as login codes or sign-in alerts. Until you do, Pocket ID sends no email and writes no login codes to its logs.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes, but do it before you add passkeys if you can. A passkey belongs to one domain, and Pocket ID ties every passkey and every app's issuer to its address. Add a domain to the pocket-id service and deploy, and the template moves Pocket ID's address to it. Passkeys made on the old address then stop working, so each person signs in with a login link and adds a new one, and each app needs its issuer changed.",
    },
    {
      q: "Where is my data stored, and how do updates work?",
      a: "Users, passkeys, OIDC clients, settings, the signing keys and uploaded images all live in PostgreSQL on the postgres service's volume. The signing keys are encrypted with `ENCRYPTION_KEY`, which the template made at install and keeps sealed: keep it, as the database is no use without it. Pocket ID updates its database itself when a newer version starts. Ployz snapshots the database volume before each deploy and hourly when it changes; add your own S3 bucket under **Organization** → **Backups** to keep copies off the server.",
    },
    {
      q: "Is Pocket ID free?",
      a: "Yes. Pocket ID is open source under the BSD 2-Clause license, with no paid edition and no limit on users or apps, so you pay only for the server. It sends the Pocket ID project an anonymous count of running instances once a day; add `ANALYTICS_DISABLED` = `true` to the pocket-id service's variables and deploy to stop it.",
    },
    {
      q: "Pocket ID, Authentik or ZITADEL: which should I pick?",
      a: "Pocket ID is the simplest: passkeys only, OpenID Connect only, and a few screens to learn, which suits a homelab or a small team. [Authentik](/templates/authentik) adds passwords, flows you design yourself, SAML, LDAP and a proxy in front of apps without sign-in of their own. [ZITADEL](/templates/zitadel) and [Logto](/templates/logto) are built for adding sign-in to apps you write, with passwords, social login and organizations.",
    },
  ],
  license: "BSD-2-Clause",
  pairsWith: ["immich", "grafana", "outline", "paperless-ngx"],
};
