import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["forgejo", "git", "gitea", "code-hosting", "github-alternative", "development", "postgres"],
  website: "https://forgejo.org",
  repository: "https://codeberg.org/forgejo/forgejo",
  docs: "https://forgejo.org/docs/latest/",
  author: "getployz",
  primaryKeyword: "forgejo docker",
  secondaryKeywords: [
    "forgejo docker",
    "forgejo docker compose",
    "forgejo hosting",
    "self host forgejo",
    "deploy forgejo",
    "self-hosted github alternative",
  ],
  title: "Self-host Forgejo with Docker, a GitHub alternative",
  summary: "Run Forgejo, the community-run Git forge behind Codeberg, on PostgreSQL on a server you rent: repositories, pull requests and issues, ready to sign in.",
  about: "Forgejo is a self-hosted Git forge: repositories, pull requests with code review, issues, wikis, releases, a package registry and built-in CI (Forgejo Actions), in one lightweight Go program. It looks and works much like GitHub, so your team already knows it.\n\nForgejo started in 2022 as a fork of Gitea, after Gitea's domain and trademark moved to a for-profit company, and became a separate project in 2024. It's developed in the open on Codeberg, decided on by its community and sheltered by Codeberg e.V., a German non-profit, which also runs the largest public Forgejo at codeberg.org. Choose it over Gitea if community governance and a copyleft (GPL) license matter to you; choose it over GitHub to keep your code, issues and users on your own server.\n\nThis template runs Forgejo's long-term-support release on PostgreSQL, with your repositories on a volume. The deploy creates your admin account from the username, email and password you choose at install, so there's no setup wizard: open the address and sign in. Git works over HTTPS on your Forgejo address.",
  replaces: [
    {
      name: "GitHub Team",
      url: "https://github.com/pricing",
      price: "$4 per user a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Forgejo address, shown on the forgejo service in the dashboard, once the deploy finishes.",
    "Choose **Sign in** and use the admin username and password you chose at install.",
    "Choose **+** → **New repository**, name it and choose **Create repository**.",
    "Under your avatar → **Settings** → **Applications**, choose **New access token**, set **repository** to **Read and write** and choose **Generate token**. Push to the HTTPS address shown on the repository page with your username and that token as the password.",
  ],
  faqs: [
    {
      q: "Is self-hosted Forgejo free?",
      a: "Yes. Forgejo is free software under the GPL (version 3 or later), with no paid edition and no limit on users or repositories, so you pay only for the server.",
    },
    {
      q: "How is this different from running Forgejo with Docker Compose?",
      a: "It runs the official Forgejo container image with PostgreSQL, as Forgejo's own Docker Compose example does, without the file. Ployz puts Forgejo on HTTPS at its own address, sets the root URL from it, generates the secret key, internal token and database password, locks the web installer, creates your admin account, and keeps Forgejo on its 15 LTS line.",
    },
    {
      q: "Forgejo or Gitea: which should I pick?",
      a: "They share most of their code and feel almost the same to use. Forgejo is run by its community under the umbrella of the non-profit Codeberg e.V., is licensed GPL, ships long-term-support releases, and focuses on security fixes and federation. Gitea is MIT licensed and backed by Gitea Ltd, a company that also sells a hosted and enterprise version. Pick Forgejo if you want a forge with community governance and a non-profit home; it's what Codeberg runs.",
    },
    {
      q: "How much memory does Forgejo need?",
      a: "Little. Forgejo is a single Go program, and a small team's instance uses well under 1 GB of memory. With PostgreSQL beside it, a 2 vCPU, 4 GB server leaves room for other apps. Forgejo Actions runners, which build and test your code, are what need more CPU and memory.",
    },
    {
      q: "Can I clone and push over SSH?",
      a: "Not with this template. Git over SSH needs its own TCP port, and Ployz publishes only web (HTTPS) addresses, so SSH is off and Forgejo shows only HTTPS clone addresses. Clone and push over HTTPS with your username and an access token as the password: avatar → **Settings** → **Applications** → **New access token**, with **repository** set to **Read and write**. A Git credential manager remembers it for you.",
    },
    {
      q: "Can other people sign up?",
      a: "No. Self-registration is off, so strangers can't make accounts on your public address. As the admin, add people under **Site administration** → **User accounts** → **Create user account**. To let anyone sign up, set the variable `FORGEJO__service__DISABLE_REGISTRATION` to `false` on the forgejo service in the dashboard and deploy.",
    },
    {
      q: "I forgot the admin password. How do I get back in?",
      a: "The password you chose at install is only used once, to create the admin account, so changing the install field later does nothing. **Forgot password** needs email, which the template doesn't set up. If there's a second admin, they can set a new password for you under **Site administration** → **User accounts**. Set up email while you can still sign in.",
    },
    {
      q: "Where does Forgejo keep my data?",
      a: "Users, issues, pull requests and settings live in the PostgreSQL service. Git repositories, Git LFS files, attachments, avatars and packages live on the `forgejo-data` volume. Back up both: a database without its repositories, or the other way round, can't be restored on its own.",
    },
    {
      q: "Does Forgejo Actions work?",
      a: "Yes, once a runner is connected. Forgejo Actions is on, and workflows go in `.forgejo/workflows`. Deploy the [Gitea Runner](/templates/gitea-runner) template, which Forgejo accepts, with your Forgejo address and the token from **Site administration** → **Actions** → **Runners** → **Show registration token**. It registers on its first start and runs jobs with `runs-on: alpine`. Ployz gives containers no Docker socket, so jobs run as shell steps inside the runner's own Alpine container: `actions/checkout` and other JavaScript actions work, and you install tools with `apk add`, but job `container:` images, `services:` and Docker-based actions don't.",
    },
    {
      q: "How do I send email?",
      a: "Email is off until you set it up, so notifications and password resets aren't sent. Add the variables `FORGEJO__mailer__ENABLED` (`true`), `FORGEJO__mailer__PROTOCOL` (`smtps` or `smtp+starttls`), `FORGEJO__mailer__SMTP_ADDR`, `FORGEJO__mailer__SMTP_PORT`, `FORGEJO__mailer__USER`, `FORGEJO__mailer__PASSWD` and `FORGEJO__mailer__FROM` to the forgejo service, then deploy.",
    },
    {
      q: "How do updates work?",
      a: "The forgejo service runs the `15-rootless` tag, Forgejo's long-term-support line, supported until July 2027. When Forgejo ships a newer 15.x release, the forgejo service's panel in the dashboard shows it under **Latest**. A **Redeploy** keeps the image it ran, so to update, set **Container image** on the forgejo service to that release's tag and deploy it. Moving to the next LTS line (19, due April 2027) is a change of image tag; Forgejo migrates its database on start, so back up first.",
    },
  ],
  verified: "2026-12-10",
  license: "GPL-3.0-or-later",
  pairsWith: [
    "gitea-runner",
    "code-server",
    "postgres",
    "n8n",
    "weblate",
    "tolgee",
  ],
};

import { group, hex, input, inputRef, postgres, secret, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "forgejo" });

const createAdmin = [
  "set -e",
  "/usr/local/bin/docker-setup.sh",
  "forgejo migrate",
  "admins=\"$(forgejo admin user list --admin)\"",
  "if [ \"$(printf '%s\\n' \"$admins\" | wc -l)\" -gt 1 ]; then echo \"Forgejo already has an admin account\"; exit 0; fi",
  "exec forgejo admin user create --admin --username \"$FORGEJO_ADMIN_USERNAME\" --email \"$FORGEJO_ADMIN_EMAIL\" --password \"$FORGEJO_ADMIN_PASSWORD\" --must-change-password=false",
].join("\n");

const jwtSecret = () => secret(43, "A-Za-z0-9_-");

const app = service("forgejo", {
  image: "codeberg.org/forgejo/forgejo:15-rootless",
  template: { id: "forgejo", version: 3 },
  preDeployCommand: createAdmin,
  preDeployTimeout: 300,
  healthcheck: { path: "/api/healthz", timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    FORGEJO__database__DB_TYPE: "postgres",
    FORGEJO__database__HOST: `${db.env.PGHOST}:${db.env.PGPORT}`,
    FORGEJO__database__NAME: db.env.PGDATABASE,
    FORGEJO__database__USER: db.env.PGUSER,
    FORGEJO__database__PASSWD: db.env.PGPASSWORD,
    FORGEJO__server__DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    FORGEJO__server__ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    FORGEJO__server__HTTP_PORT: "3000",
    FORGEJO__server__DISABLE_SSH: "true",
    FORGEJO__server__START_SSH_SERVER: "false",
    FORGEJO__server__LFS_START_SERVER: "true",
    FORGEJO__server__LFS_JWT_SECRET: jwtSecret(),
    FORGEJO__security__INSTALL_LOCK: "true",
    FORGEJO__security__SECRET_KEY: hex(32),
    FORGEJO__security__INTERNAL_TOKEN: hex(32),
    FORGEJO__oauth2__JWT_SECRET: jwtSecret(),
    FORGEJO__service__DISABLE_REGISTRATION: "true",
    FORGEJO_ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    FORGEJO_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    FORGEJO_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "forgejo",
  version: 3,
  requires: [],
  appVersion: "15",
  name: "Forgejo",
  description: "Self-hosted Forgejo, the community-run Git forge and GitHub alternative behind Codeberg, with repositories, pull requests and issues on PostgreSQL.",
  category: "development",
  icon: "forgejo",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "Your sign-in name for Forgejo's admin account. Letters, numbers, dashes and dots. Forgejo reserves the name admin.",
      required: true,
      default: "owner",
      pattern: "[A-Za-z0-9.-]+",
    }),
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email address on that account. Put your own; you can also sign in with it.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "Only used to create the account; change it later in Forgejo.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("forgejo-data", [{ service: "forgejo", path: "/var/lib/gitea" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("Forgejo", ["forgejo", "postgres"])],
});
