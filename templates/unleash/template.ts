import { group, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "unleash" });

const app = service("unleash", {
  image: "unleashorg/unleash-server:8",
  template: { id: "unleash", version },
  healthcheck: { path: "/health", port: 4242, timeoutSeconds: 120 },
  public: { port: 4242 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    UNLEASH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    UNLEASH_DEFAULT_ADMIN_USERNAME: "admin",
    UNLEASH_DEFAULT_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "unleash",
  version,
  requires: ["healthcheck_port"],
  appVersion: "8",
  name: "Unleash",
  description: "Feature flags for gradual rollouts, kill switches and A/B tests, with SDKs for every major language, on PostgreSQL.",
  category: "development",
  icon: "unleash",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters, any letters, numbers or symbols. You sign in to Unleash as admin with this password, so save it in your password manager.",
      minLength: 12,
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Unleash", ["unleash", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["unleash", "feature flags", "feature toggles", "feature management", "a/b testing", "launchdarkly alternative"],
  website: "https://www.getunleash.io",
  repository: "https://github.com/Unleash/unleash",
  docs: "https://docs.getunleash.io",
  author: "getployz",
  primaryKeyword: "unleash self hosted",
  secondaryKeywords: [
    "self host unleash",
    "unleash docker",
    "open source feature flags",
    "self hosted feature flags",
    "launchdarkly alternative",
    "unleash feature toggle",
  ],
  title: "Self-host Unleash feature flags on your own server",
  summary: "Run Unleash with PostgreSQL on a server you rent: turn features on for some users, roll them out gradually and switch them off without a deploy.",
  about:
    "Unleash is a feature flag service. You wrap new code in a flag, and Unleash decides at runtime who gets it: everyone, nobody, a percentage of users, or people who match rules such as a user ID or a region. Release gradually, run A/B tests with variants, and turn a broken feature off in seconds without shipping code. Official SDKs cover Node.js, Go, Java, Python, Ruby, .NET, PHP, Rust, React, iOS, Android and more. Backend SDKs evaluate flags locally, so your app keeps working if Unleash is down.\n\nThis template runs the open-source edition on PostgreSQL. It has no seat limit; it comes with one project and two environments, development and production. The admin account is created on the first deploy with a password you choose at install.",
  replaces: [
    {
      name: "Unleash Pay-As-You-Go",
      url: "https://www.getunleash.io/pricing",
      price: "$75 per seat a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "Unleash and its PostgreSQL use about 400 MB of memory between them. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Unleash address, shown on the unleash service in the dashboard, and sign in: type `admin` in the **Email** field, with the admin password you chose at install.",
    "On the home page choose **Create flag manually**, name the flag, then turn it on in the **development** environment.",
    "Under **Admin settings** → **Access control** → **API access**, choose **New API token**, keep **Backend SDK** and **development**, and give the token and your Unleash address plus `/api` to an Unleash SDK in your app.",
    "Add your team under **Admin settings** → **User config** → **Users**. Without email set up, Unleash shows each new person's invite link for you to send them.",
  ],
  faqs: [
    {
      q: "Is self-hosted Unleash free?",
      a: "Yes. The open-source edition is licensed under the AGPL and has no seat limit, so you pay only for the server. It includes one project, the development and production environments, gradual rollouts, variants and segments. More projects and environments, SSO, change requests and custom roles need Unleash Enterprise.",
    },
    {
      q: "How do my apps connect to Unleash?",
      a: "Create an API token under **Admin settings** → **Access control** → **API access**. Backend apps use a **Backend SDK** token with your Unleash address plus `/api`, such as `https://unleash.example.com/api`. Browser and mobile apps use a **Frontend SDK** token with your address plus `/api/frontend`, which only returns the flags that are on for that user.",
    },
    {
      q: "Who can open my Unleash?",
      a: "Anyone with the address reaches Unleash's own sign-in, and only people with an account get past it. There's no Ployz login in front, because SDKs call the same address with their API tokens. The `admin` account is the only one at first; you add the others.",
    },
    {
      q: "What happens if I forget the admin password?",
      a: "Another admin can make a reset link for you under **Admin settings** → **User config** → **Users**. Until you add a second admin, nobody can, and without email set up **Forgot your password?** sends nothing. Editing `UNLEASH_DEFAULT_ADMIN_PASSWORD` later does nothing either, because Unleash reads it only when it has no users yet. Keep the password in a password manager, and give a second person the Admin role early.",
    },
    {
      q: "Does Unleash send email?",
      a: "Not until you set it up. Without a mail server, Unleash sends no invites or password resets and shows invite and reset links in the app for you to pass on; they aren't written to its logs. To send mail, set `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, a Sealed `EMAIL_PASSWORD` and `EMAIL_SENDER` on the unleash service and deploy.",
    },
  ],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-18",
  pairsWith: [
    "sentry",
    "glitchtip",
    "grafana",
  ],
};
