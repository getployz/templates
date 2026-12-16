import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["gitlab", "git", "github alternative", "code hosting", "ci/cd", "devops", "postgres", "redis"],
  website: "https://about.gitlab.com/install/",
  repository: "https://gitlab.com/gitlab-org/gitlab",
  docs: "https://docs.gitlab.com/install/docker/",
  author: "getployz",
  primaryKeyword: "gitlab self hosted",
  secondaryKeywords: [
    "self host gitlab",
    "gitlab docker",
    "gitlab docker compose",
    "gitlab hosting",
    "deploy gitlab",
  ],
  title: "Self-host GitLab CE with Docker on your own server",
  summary: "Run GitLab Community Edition, the open-source GitHub alternative with merge requests, issues and CI/CD, on your own server with PostgreSQL and Redis.",
  about: "GitLab is a complete DevOps platform: Git repositories with a web IDE, merge requests with code review, issues and boards, wikis, a built-in CI/CD system, package and container registries, and fine-grained groups and permissions. GitLab Community Edition (CE) is the free, open-source edition you can run yourself, so your code, issues and pipelines stay on a server you control instead of GitLab.com or GitHub.\n\nThis template runs GitLab's official Omnibus Docker image, `gitlab/gitlab-ce`, with PostgreSQL and Redis as their own services and the memory-saving settings from GitLab's guide for small servers. The first deploy sets up the database and your `root` account with the password you choose at install, and closes sign-up so strangers can't register. Ployz serves it over HTTPS on your domain. You clone and push over HTTPS with an access token; SSH isn't available. GitLab is heavy: give it a server with at least 4 GB of memory, ideally 8 GB, to itself.",
  replaces: [
    {
      name: "GitLab Premium",
      url: "https://about.gitlab.com/pricing/",
      price: "$29 per user a month, billed yearly",
    },
    {
      name: "GitHub Team",
      url: "https://github.com/pricing",
      price: "$4 per user a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 80,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. GitLab runs in 4 GB with the template's tuning, but 8 GB leaves room for CI, imports and other apps.",
  },
  firstSteps: [
    "Open your GitLab address, shown on the gitlab service in the dashboard, once the deploy finishes. The first deploy takes several minutes while GitLab sets up its database.",
    "Sign in with the username **root** and the root password you chose at install.",
    "GitLab asks you to create your first project: enter a group name and a project name and choose **Continue**, then **Skip** the profile form.",
    "Make a token under your avatar → **Edit profile** → **Access** → **Personal access tokens** → **Generate token** → **Legacy token** with the **write_repository** scope, then push to the project's HTTPS address with the username **root** and the token as the password.",
  ],
  faqs: [
    {
      q: "Is self-hosted GitLab free?",
      a: "Yes. GitLab Community Edition is open source under the MIT license, with no limit on users, projects or pipelines, so you pay only for the server. Premium and Ultimate features (such as merge request approval rules, epics and security dashboards) need GitLab Enterprise Edition and a paid license, and aren't part of this template.",
    },
    {
      q: "How much memory does GitLab need?",
      a: "GitLab recommends 8 GB for a single server; with the template's settings for small servers it runs in about 2.5 GB, so a 4 GB server is the floor and 8 GB is comfortable. The template runs Puma in single mode, lowers Sidekiq's concurrency to 10, turns off GitLab's bundled Prometheus monitoring and makes Rails and Gitaly return memory sooner, as GitLab's guide for memory-constrained environments describes. PostgreSQL and Redis run as their own services, so you can move them to another server.",
    },
    {
      q: "GitLab or Gitea: which should I pick?",
      a: "GitLab is a full DevOps suite: built-in CI/CD, a container registry, planning boards and security scanning in one app, and it needs 4 GB of memory or more. [Gitea](/templates/gitea) is one small Go program that runs on 1 GB and covers repositories, pull requests, issues, packages and GitHub-style Actions. Pick GitLab when you want its CI and DevOps tools in one place, and Gitea or [Forgejo](/templates/forgejo) for a fast, light Git server.",
    },
    {
      q: "How is this different from running GitLab with Docker Compose?",
      a: "It runs the same `gitlab/gitlab-ce` image that GitLab's Docker Compose example does, without the file. Ployz sets `external_url` to your HTTPS address and keeps GitLab's nginx on plain HTTP behind Ployz's TLS, so you don't manage certificates. PostgreSQL and Redis are separate services with generated passwords instead of the ones bundled in the image. The first deploy creates your root account and closes sign-up, and `/etc/gitlab`, `/var/opt/gitlab` and `/var/log/gitlab` live on volumes.",
    },
    {
      q: "Can I clone and push over SSH?",
      a: "No. Ployz gives a service an HTTPS address but no raw TCP port, so the template turns SSH off and project pages show only the HTTPS clone address. Clone and push over HTTPS: make a token under your avatar → **Edit profile** → **Access** → **Personal access tokens** → **Generate token** → **Legacy token** with the **write_repository** scope, and use it as the password when Git asks, or store it with your Git credential helper. Git LFS works over HTTPS too.",
    },
    {
      q: "Who can open my GitLab?",
      a: "Anyone with the address reaches GitLab's sign-in page and can browse projects you make public. Private and internal projects need a GitLab account. Sign-up is off, so only people you add get one. GitLab keeps its own accounts, so there's no Ployz login in front of it, and Git clients and runners reach it directly.",
    },
    {
      q: "How do I add my team?",
      a: "Sign in as root and open **Admin** → **Users** → **New user**. Without email set up, GitLab can't send the set-password link, so edit the new user afterwards to set a password and share it. To let people register themselves, turn on **Admin** → **Settings** → **General** → **Sign-up restrictions** → **Sign-up enabled**, ideally with **Require admin approval for new sign-ups**.",
    },
    {
      q: "Does GitLab CI/CD work?",
      a: "Yes, pipelines are on, but jobs run on a GitLab Runner, which this template doesn't include. Install a runner on any machine with Docker, create it under **Admin** → **CI/CD** → **Runners** → **Create instance runner**, and register it with the token and your GitLab address. Runners connect to GitLab over HTTPS, so they work from anywhere.",
    },
    {
      q: "Why did my first deploy fail with a password error?",
      a: "GitLab refuses a root password that is common or predictable, such as one containing \"gitlab\", \"root\" or part of the root email, and the gitlab service's log says \"Password must not contain commonly used combinations of words and letters\". Open the gitlab service's **Variables**, delete `GITLAB_ROOT_PASSWORD`, add it again with a stronger password and **Sealed** ticked, and deploy. The setup picks up where it stopped.",
    },
    {
      q: "I forgot the root password. How do I get back in?",
      a: "The root password you chose at install is used only on the first deploy, so changing the install field later does nothing. If you changed it in GitLab, sign in with the new one. **Forgot your password?** only works once GitLab can send email, so set up email (below) or make a second admin while you can still sign in.",
    },
    {
      q: "Why don't emails go out?",
      a: "The template doesn't set up email, so GitLab doesn't send notifications, confirmations or password resets. Add your SMTP server to `GITLAB_OMNIBUS_CONFIG` on the gitlab service, with lines such as `gitlab_rails['smtp_enable'] = true`, `gitlab_rails['smtp_address']`, `gitlab_rails['smtp_port']`, `gitlab_rails['smtp_user_name']`, `gitlab_rails['smtp_password']` and `gitlab_rails['gitlab_email_from']`, then deploy.",
    },
    {
      q: "Where does GitLab keep my data?",
      a: "Users, projects, issues, merge requests and settings live in the PostgreSQL service. Git repositories, uploads, LFS objects, CI artifacts and packages live on the `gitlab-data` volume at `/var/opt/gitlab`, and GitLab's secrets (`gitlab-secrets.json`, which decrypts CI variables and two-factor settings) on the `gitlab-config` volume at `/etc/gitlab`. Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up all three volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). The data volume starts at 30 GB; grow it from the volume in the dashboard when you need more room.",
    },
    {
      q: "How do I update GitLab?",
      a: "GitLab publishes only full version tags, so the template pins one release, `19.6.3-ce.0`. To update, back up, check GitLab's upgrade path tool for the required stops between your version and the target (there are stops inside a major version too), then change the gitlab service's image to the next tag on that path and deploy. GitLab migrates its database as it starts; let its background migrations finish under **Admin** → **Monitoring** → **Background migrations** before the next step.",
    },
  ],
  verified: "2026-12-16",
  license: "MIT",
  pairsWith: [
    "postgres",
    "gitea",
    "n8n",
  ],
};

import { group, input, inputRef, postgres, redis, service, template, volume } from "../../src/helpers.ts";

// GitLab loads its whole schema in one transaction, which needs more locks than PostgreSQL's default of 64.
const db = postgres("postgres", { database: "gitlab", user: "gitlab", settings: { max_locks_per_transaction: "128" } });
const cache = redis();

const omnibusConfig = [
  "external_url 'https://${{ PLOYZ_PUBLIC_DOMAIN }}'",
  "letsencrypt['enable'] = false",
  "gitlab_rails['nginx']['listen_port'] = 80",
  "gitlab_rails['nginx']['listen_https'] = false",
  "gitlab_sshd['enable'] = false",
  "postgresql['enable'] = false",
  "gitlab_rails['db_adapter'] = 'postgresql'",
  "gitlab_rails['db_encoding'] = 'unicode'",
  "gitlab_rails['db_host'] = ENV['GITLAB_DB_HOST']",
  "gitlab_rails['db_port'] = ENV['GITLAB_DB_PORT'].to_i",
  "gitlab_rails['db_database'] = ENV['GITLAB_DB_NAME']",
  "gitlab_rails['db_username'] = ENV['GITLAB_DB_USER']",
  "gitlab_rails['db_password'] = ENV['GITLAB_DB_PASSWORD']",
  "redis['enable'] = false",
  "gitlab_rails['redis_host'] = ENV['GITLAB_REDIS_HOST']",
  "gitlab_rails['redis_port'] = ENV['GITLAB_REDIS_PORT'].to_i",
  "gitlab_rails['redis_password'] = ENV['GITLAB_REDIS_PASSWORD']",
  "puma['worker_processes'] = 0",
  "sidekiq['concurrency'] = 10",
  "gitlab_kas['enable'] = false",
  "prometheus_monitoring['enable'] = false",
  "gitlab_rails['env'] = { 'MALLOC_CONF' => 'dirty_decay_ms:1000,muzzy_decay_ms:1000' }",
  "gitaly['env'] = { 'MALLOC_CONF' => 'dirty_decay_ms:1000,muzzy_decay_ms:1000', 'GITALY_COMMAND_SPAWN_MAX_PARALLEL' => '2' }",
].join("\n");

const firstRunDone = "/etc/gitlab/ployz-first-run";

const firstRunSettings = [
  `if [ ! -f ${firstRunDone} ]; then`,
  "  if gitlab-rails runner 'exit(User.admins.exists? ? 0 : 1)' || gitlab-rake db:seed_fu; then",
  `    gitlab-rails runner 'ApplicationSetting.current.update!(signup_enabled: false, enabled_git_access_protocol: "http"); root = User.admins.order(:id).first; unless root.valid_password?(ENV["GITLAB_ROOT_PASSWORD"]); root.password = root.password_confirmation = ENV["GITLAB_ROOT_PASSWORD"]; root.save!; end' && touch ${firstRunDone}`,
  "  fi",
  `  [ -f ${firstRunDone} ] || touch /tmp/ployz-first-run-failed`,
  "fi",
].join("\n");

const firstRun = [
  `if [ -f ${firstRunDone} ]; then echo "GitLab is already set up"; exit 0; fi`,
  `if [ "\${#GITLAB_ROOT_PASSWORD}" -lt 8 ]; then echo "The root password must be at least 8 characters"; exit 1; fi`,
  "GITLAB_SKIP_TAIL_LOGS=true /assets/init-container &",
  "init=$!",
  `while [ ! -f ${firstRunDone} ]; do`,
  `  if [ -f /tmp/ployz-first-run-failed ] || ! kill -0 "$init" 2>/dev/null; then echo "GitLab's first setup failed; see the log above"; exit 1; fi`,
  "  sleep 5",
  "done",
  "gitlab-ctl stop",
  'echo "GitLab is set up"',
].join("\n");

const app = service("gitlab", {
  image: "gitlab/gitlab-ce:19.6.3-ce.0",
  template: { id: "gitlab", version: 2 },
  preDeployCommand: firstRun,
  preDeployTimeout: 3600,
  healthcheck: { command: ["/opt/gitlab/embedded/bin/curl", "--fail", "--silent", "--max-time", "10", "http://localhost/-/readiness?all=1"], timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    GITLAB_OMNIBUS_CONFIG: omnibusConfig,
    GITLAB_POST_RECONFIGURE_SCRIPT: firstRunSettings,
    GITLAB_DB_HOST: db.env.PGHOST,
    GITLAB_DB_PORT: db.env.PGPORT,
    GITLAB_DB_NAME: db.env.PGDATABASE,
    GITLAB_DB_USER: db.env.PGUSER,
    GITLAB_DB_PASSWORD: db.env.PGPASSWORD,
    GITLAB_REDIS_HOST: cache.env.REDISHOST,
    GITLAB_REDIS_PORT: cache.env.REDISPORT,
    GITLAB_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    GITLAB_ROOT_EMAIL: inputRef("ROOT_EMAIL"),
    GITLAB_ROOT_PASSWORD: inputRef("ROOT_PASSWORD"),
    GITLAB_DISABLE_OPENSSH: "true",
    GITLAB_PROMETHEUS_METRICS_ENABLED: "false",
  },
});

export default template({
  id: "gitlab",
  version: 2,
  requires: [],
  appVersion: "19.6",
  name: "GitLab",
  description: "Self-hosted GitLab Community Edition, the open-source GitHub and GitLab.com alternative with merge requests, issues and CI/CD, on PostgreSQL and Redis.",
  category: "development",
  icon: "gitlab",
  inputs: [
    input.string("ROOT_EMAIL", {
      label: "Root email",
      hint: "The email address on the root account. Use your own; commits made with it link to your profile.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("ROOT_PASSWORD", {
      label: "Root password",
      hint: "At least 8 characters. GitLab refuses common passwords and predictable ones, such as any containing gitlab, root or part of the root email. You sign in as root with it.",
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [
    volume("gitlab-config", [{ service: "gitlab", path: "/etc/gitlab" }], { sizeGb: 1 }),
    volume("gitlab-data", [{ service: "gitlab", path: "/var/opt/gitlab" }], { sizeGb: 30 }),
    volume("gitlab-logs", [{ service: "gitlab", path: "/var/log/gitlab" }], { sizeGb: 5 }),
    ...db.volumes,
    ...cache.volumes,
  ],
  groups: [group("GitLab", ["gitlab", "postgres", "redis"])],
});
