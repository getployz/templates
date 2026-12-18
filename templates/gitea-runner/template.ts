import { config, group, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const settings = `log:
  level: info
runner:
  file: /data/.runner
  capacity: 2
  timeout: 3h
  labels:
    - "alpine:host"
metrics:
  enabled: true
  addr: ":9101"
`;

const runner = service("gitea-runner", {
  image: "gitea/runner:6",
  template: { id: "gitea-runner", version },
  healthcheck: { path: "/healthz", port: 9101, timeoutSeconds: 180 },
  env: {
    CONFIG_FILE: "/etc/gitea-runner/config.yaml",
    GITEA_INSTANCE_URL: inputRef("INSTANCE_URL"),
    GITEA_RUNNER_REGISTRATION_TOKEN: inputRef("REGISTRATION_TOKEN"),
    GITEA_RUNNER_NAME: "${{ PLOYZ_SERVICE_NAME }}",
  },
});

export default template({
  id: "gitea-runner",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6",
  name: "Gitea Runner",
  description: "An Actions runner for your Forgejo or Gitea: workflows in each repository run on every push, as shell steps in the runner's container.",
  category: "development",
  icon: "gitea-runner",
  inputs: [
    input.string("INSTANCE_URL", {
      label: "Forge address",
      hint: "The address of your Forgejo or Gitea as you open it in the browser, starting with https://, such as https://git.example.com.",
      required: true,
    }),
    input.secret("REGISTRATION_TOKEN", {
      label: "Registration token",
      hint: "In your forge, open Site administration → Actions → Runners, then Show registration token on Forgejo or Create new Runner on Gitea, and copy the token. An organization's or repository's settings have the same page.",
      minLength: 20,
    }),
  ],
  services: [runner],
  volumes: [volume("gitea-runner-data", [{ service: "gitea-runner", path: "/data" }], { sizeGb: 1 })],
  configs: [config("settings", [{ name: "config.yaml", content: settings }], [{ service: "gitea-runner", path: "/etc/gitea-runner" }])],
  groups: [group("Gitea Runner", ["gitea-runner"])],
});

export const meta: TemplateMeta = {
  tags: ["gitea runner", "forgejo runner", "act runner", "gitea actions", "forgejo actions", "ci", "cd", "github actions alternative"],
  website: "https://docs.gitea.com/usage/actions/overview",
  repository: "https://gitea.com/gitea/runner",
  docs: "https://docs.gitea.com/runner/registration/",
  author: "getployz",
  primaryKeyword: "gitea actions runner docker",
  secondaryKeywords: [
    "forgejo actions runner",
    "self hosted gitea runner",
    "gitea act_runner docker",
    "forgejo runner docker",
    "gitea actions self hosted",
    "self hosted ci cd",
  ],
  title: "Self-host a Gitea Actions runner for Forgejo and Gitea",
  summary: "Run Gitea's Actions runner on a server you rent and connect it to your Forgejo or Gitea: GitHub Actions-style workflows run on every push.",
  about:
    "Forgejo and Gitea both have Actions, a CI system that reads GitHub Actions-style workflow files from `.forgejo/workflows` or `.gitea/workflows` in each repository. The forge only schedules the jobs; a runner fetches them, runs their steps and sends the logs back. This template runs that runner: Gitea Runner (formerly `act_runner`), the MIT-licensed runner from the Gitea project, which Forgejo accepts too.\n\nAt install you give it your forge's address and a registration token from the forge's runners page. On its first start the runner registers itself and saves its identity on a small volume, so redeploys keep the same runner. It then shows up in your forge as **Idle**, with the label `alpine`.\n\nPloyz doesn't give containers a Docker socket or privileged mode, so this runner can't start a container per job the way a runner on your own machine does. It runs every job directly inside its own Alpine Linux container, in the runner's host mode: `run:` steps are shell commands, and JavaScript actions such as `actions/checkout` work, because the runner brings its own Node.js for them. Install what your build needs with `apk add`. Job `container:` images, `services:` and Docker-based actions don't work. That suits building, testing and deploying your own projects, not running workflows from people you don't trust.",
  replaces: [
    {
      name: "GitHub Actions",
      url: "https://docs.github.com/en/billing/reference/actions-runner-pricing",
      price: "$0.006 a minute for a Linux runner past the free minutes",
    },
    {
      name: "Codeberg CI",
      url: "https://docs.codeberg.org/ci/actions/",
      price: "Shared runners with limited capacity, by request",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The runner uses about 30 MB of memory at rest; your builds need the rest.",
  },
  firstSteps: [
    "Once the deploy finishes, open your forge's **Site administration** → **Actions** → **Runners** (or the runners page where you made the token). The runner is listed under the gitea-runner service's name, **Idle**, with the label `alpine`.",
    "In a repository, add a workflow file: `.forgejo/workflows/ci.yml` on Forgejo or `.gitea/workflows/ci.yml` on Gitea, with `on: [push]` and a job that has `runs-on: alpine` and steps such as `- uses: actions/checkout@v4` and `- run: apk add --no-cache nodejs npm && npm ci && npm test`.",
    "Commit and push it, then open the repository's **Actions** tab. The run shows up with its live log, and its result appears on the commit.",
  ],
  faqs: [
    {
      q: "Is it free?",
      a: "Yes. Gitea Runner is open source under the MIT license, with no limit on jobs or build minutes. You pay only for the server.",
    },
    {
      q: "Does it work with Forgejo?",
      a: "Yes. Forgejo accepts Gitea's runner: it registers with a token from Forgejo's runners page and runs Forgejo Actions workflows, with actions fetched from `data.forgejo.org`. The template uses Gitea's runner for both forges because Forgejo's own runner image runs jobs as an unprivileged user, which can't install build tools without Docker.",
    },
    {
      q: "Why don't my jobs run in their own container image?",
      a: "A runner usually starts each job in a Docker container, which needs a Docker socket. Ployz doesn't give containers one, nor privileged mode, so this runner uses host mode: every job runs as root directly inside the runner's Alpine Linux container. `run:` steps work, and so do JavaScript actions such as `actions/checkout` and `actions/cache`, because the runner downloads its own Node.js for them. Job `container:` images, `services:`, `uses: docker://…` and actions built from a Dockerfile don't. Actions that download prebuilt tools for Ubuntu, such as `actions/setup-node`, fail on Alpine; install the tool with `apk add` instead, such as `apk add --no-cache nodejs npm`. What a job installs stays until the runner is redeployed.",
    },
    {
      q: "Is it safe to run workflows from other people?",
      a: "Not with this setup. Jobs run without isolation inside the runner, so a workflow can read the runner's credentials and the files of other jobs running at the same time. Register the runner on your own repositories, organization or forge, and keep workflows from forks behind your approval, which both forges ask for by default.",
    },
    {
      q: "Where do I get the registration token?",
      a: "Where you make it decides which repositories the runner serves. For every repository on the forge, an admin opens **Site administration** → **Actions** → **Runners**, then **Show registration token** on Forgejo or **Create new Runner** on Gitea. For one organization or user, it's **Settings** → **Actions** → **Runners** there; for one repository, the repository's **Settings** → **Actions** → **Runners**. The runner uses the token once, to register; after that it signs in with its own credentials, saved on the `gitea-runner-data` volume.",
    },
    {
      q: "How do I change the label or run more jobs at once?",
      a: "Open the `gitea-runner-settings` config on the gitea-runner service in the dashboard. Change `labels` to name the runner differently, keeping `:host` at the end of each, such as `- \"linux:host\"`, and raise `capacity` from 2 to run more jobs at once. Deploy, and the runner announces its new labels to the forge on start.",
    },
    {
      q: "Can I run more than one runner?",
      a: "Not by raising replicas: each runner needs its own registration, saved on its own volume. Install this template again, in the same project or on another Server, with the same or a new registration token. Each install registers as its own runner.",
    },
    {
      q: "I deleted the runner in my forge. How do I get it back?",
      a: "The runner exits with \"runner is no longer registered\" once your forge no longer knows it, and keeps exiting on each restart, because its saved registration can't be reused. Remove the gitea-runner service and its `gitea-runner-data` volume in the dashboard, then install the template again with a new registration token.",
    },
    {
      q: "How do updates work?",
      a: "The service runs the `gitea/runner:6` tag, so each deploy gets the newest 6.x release. Version 7, when it comes, is a change of image tag.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  pairsWith: ["forgejo", "gitea", "verdaccio"],
};
