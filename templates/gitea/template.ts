import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["gitea", "git", "github alternative", "code hosting", "ci", "postgres"],
  website: "https://about.gitea.com",
  repository: "https://github.com/go-gitea/gitea",
  docs: "https://docs.gitea.com/installation/install-with-docker-rootless",
  author: "getployz",
  primaryKeyword: "gitea docker",
  secondaryKeywords: [
    "gitea docker",
    "gitea docker compose",
    "self host gitea",
    "gitea hosting",
    "deploy gitea",
    "self-hosted github alternative",
  ],
  title: "Self-host Gitea with Docker: a lightweight GitHub alternative",
  summary: "Run Gitea, the lightweight open-source GitHub alternative with pull requests, issues and Actions, from its Docker image with PostgreSQL on your own server.",
  about: "Gitea is a self-hosted Git service in the spirit of GitHub: repositories with a web code browser, pull requests with reviews, issues, wikis, releases, a package registry, organizations and teams, and Gitea Actions, a CI system that reads GitHub Actions-style workflows. It's a single Go program that runs comfortably on a small server, which is why people pick it over GitLab when they want their own GitHub without the memory bill.\n\nThis template runs Gitea's official rootless Docker image on PostgreSQL. The installer is locked and its settings come from the template, so a public address never shows Gitea's setup page. The deploy creates your admin account from the username, email and password you choose at install, and sign-up is closed: you add everyone else from Site Administration. You clone and push over HTTPS with an access token; SSH isn't available.",
  replaces: [
    {
      name: "GitHub Team",
      url: "https://github.com/pricing",
      price: "$4 per user a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Gitea address, shown on the gitea service in the dashboard, once the deploy finishes.",
    "Choose **Sign In** and sign in with the admin username and password you chose at install.",
    "Create a repository with **+** → **New Repository**, then make an access token under your avatar → **Settings** → **Applications** with **repository** set to **Read and Write**.",
    "Copy the HTTPS address under **Code** on the repository page and push to it, with your username and the token as the password.",
  ],
  faqs: [
    {
      q: "Is self-hosted Gitea free?",
      a: "Yes. Gitea is open source under the MIT license, with no limit on users, repositories or organizations, so you pay only for the server. Gitea Enterprise and Gitea Cloud are paid offerings from the company behind Gitea and aren't part of this template.",
    },
    {
      q: "Gitea or GitLab: which should I pick?",
      a: "Gitea is one small Go program that runs well on 1 GB of memory and covers repositories, pull requests, issues, packages and GitHub-style Actions. [GitLab](/templates/gitlab) is a much bigger suite with built-in CI/CD, a container registry, planning boards and security scanning, and it wants 4 GB or more. Pick Gitea for a fast, light Git server for you or a small team, and GitLab when you want its DevOps tools in one place. [Forgejo](/templates/forgejo) is a community-run fork of Gitea.",
    },
    {
      q: "How is this different from running Gitea with Docker Compose?",
      a: "It runs the same official rootless `gitea` image and PostgreSQL that Gitea's `docker-compose.yml` example does, without the file. Ployz generates the database password and Gitea's secret key, internal token and JWT secrets, sets the root URL to your HTTPS address, locks the web installer, creates your admin account, keeps repositories on a volume and updates the image within Gitea 28 on each deploy.",
    },
    {
      q: "Can I clone and push over SSH?",
      a: "No. Ployz gives a service an HTTPS address but no raw TCP port, so Gitea's SSH server is off and repository pages show only the HTTPS clone address. Clone and push over HTTPS: make an access token under your avatar → **Settings** → **Applications**, and use it as the password when Git asks, or store it with your Git credential helper. Git LFS works over HTTPS too.",
    },
    {
      q: "Who can open my Gitea?",
      a: "Anyone with the address reaches Gitea and can browse repositories you make public. Private repositories, settings and everything else need a Gitea account. Sign-up is closed, so only people you add get an account. Gitea keeps its own accounts, so there's no Ployz login in front of it, and Git clients and runners reach it directly.",
    },
    {
      q: "How do I add my team?",
      a: "Sign in as the admin and open your avatar → **Site Administration** → **User Accounts** → **Create User Account**, then share the username and the password with them. To let people sign themselves up instead, set `GITEA__service__DISABLE_REGISTRATION` to `false` on the gitea service and deploy, but on a public address anyone can then make an account.",
    },
    {
      q: "Does Gitea Actions work?",
      a: "Yes, once a runner is connected. Actions is on, so repositories get an **Actions** tab, and workflows go in `.gitea/workflows`. Deploy the [Gitea Runner](/templates/gitea-runner) template with your Gitea address and the token from **Site Administration** → **Actions** → **Runners** → **Create new Runner**. It registers on its first start and runs jobs with `runs-on: alpine`. Ployz gives containers no Docker socket, so jobs run as shell steps inside the runner's own Alpine container: `actions/checkout` and other JavaScript actions work, and you install tools with `apk add`, but job `container:` images, `services:` and Docker-based actions don't.",
    },
    {
      q: "I forgot the admin password. How do I get back in?",
      a: "The password you chose at install is only used once, to create the admin account, so changing the install field later does nothing. If you changed it in Gitea, sign in with the new one. **Forgot password** only works once Gitea can send email, so set up email (below) or make a second admin while you can still sign in.",
    },
    {
      q: "Why don't emails go out?",
      a: "The template doesn't set up email, so Gitea doesn't send notifications or password resets. To turn it on, add `GITEA__mailer__ENABLED=true`, `GITEA__mailer__PROTOCOL=smtps`, `GITEA__mailer__SMTP_ADDR`, `GITEA__mailer__SMTP_PORT`, `GITEA__mailer__USER`, `GITEA__mailer__PASSWD` and `GITEA__mailer__FROM` to the gitea service and deploy.",
    },
    {
      q: "Where does Gitea keep my data?",
      a: "Users, issues, pull requests and settings live in the PostgreSQL service. Git repositories, LFS files, attachments, avatars and packages live on the `gitea-data` volume at `/var/lib/gitea`. Back up both. The volume starts at 20 GB; grow it from the volume in the dashboard when your repositories need more room.",
    },
  ],
  verified: "2026-12-10",
  license: "MIT",
  pairsWith: [
    "gitea-runner",
    "postgres",
    "n8n",
    "uptime-kuma",
    "weblate",
    "tolgee",
  ],
};

import { group, hex, input, inputRef, postgres, secret, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "gitea", user: "gitea" });

const createAdmin = [
  "set -e",
  "/usr/local/bin/docker-setup.sh",
  "gitea migrate >/dev/null",
  "admins=$(gitea admin user list --admin)",
  "if [ \"$(printf '%s\\n' \"$admins\" | wc -l)\" -gt 1 ]; then echo \"Gitea already has an admin\"; exit 0; fi",
  "exec gitea admin user create --admin --username=\"$GITEA_ADMIN_USERNAME\" --email=\"$GITEA_ADMIN_EMAIL\" --password=\"$GITEA_ADMIN_PASSWORD\" --must-change-password=false",
].join("\n");

const jwtSecret = () => secret(43, "A-Za-z0-9_-");

const app = service("gitea", {
  image: "docker.gitea.com/gitea:28-rootless",
  template: { id: "gitea", version: 3 },
  preDeployCommand: createAdmin,
  preDeployTimeout: 300,
  healthcheck: { path: "/api/healthz", timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    GITEA_APP_INI: "/var/lib/gitea/custom/conf/app.ini",
    GITEA__database__DB_TYPE: "postgres",
    GITEA__database__HOST: `${db.env.PGHOST}:${db.env.PGPORT}`,
    GITEA__database__NAME: db.env.PGDATABASE,
    GITEA__database__USER: db.env.PGUSER,
    GITEA__database__PASSWD: db.env.PGPASSWORD,
    GITEA__server__DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    GITEA__server__ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    GITEA__server__HTTP_PORT: "3000",
    GITEA__server__DISABLE_SSH: "true",
    GITEA__server__START_SSH_SERVER: "false",
    GITEA__server__LFS_START_SERVER: "true",
    GITEA__server__LFS_JWT_SECRET: jwtSecret(),
    GITEA__oauth2__JWT_SECRET: jwtSecret(),
    GITEA__security__INSTALL_LOCK: "true",
    GITEA__security__SECRET_KEY: hex(32),
    GITEA__security__INTERNAL_TOKEN: hex(32),
    GITEA__service__DISABLE_REGISTRATION: "true",
    GITEA__session__PROVIDER: "db",
    GITEA__actions__ENABLED: "true",
    GITEA_ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    GITEA_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    GITEA_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "gitea",
  version: 3,
  requires: [],
  appVersion: "28",
  name: "Gitea",
  description: "Self-hosted Gitea, the lightweight open-source GitHub alternative with pull requests, issues, packages and Actions, on PostgreSQL.",
  category: "development",
  icon: "gitea",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "Your Gitea username. Your repositories live under it, as in /username/repository.",
      required: true,
      default: "gitea-admin",
    }),
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email address on your Gitea account. Use your own; Git commits made with it link to your profile.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "Only used to create your account; change it later in Gitea.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("gitea-data", [{ service: "gitea", path: "/var/lib/gitea" }], { sizeGb: 20 }), ...db.volumes],
  groups: [group("Gitea", ["gitea", "postgres"])],
});
