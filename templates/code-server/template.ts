import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["code-server", "vscode", "ide", "editor", "development"],
  website: "https://coder.com/docs/code-server",
  repository: "https://github.com/coder/code-server",
  docs: "https://coder.com/docs/code-server",
  author: "getployz",
  primaryKeyword: "code server self hosted",
  secondaryKeywords: [
    "self host code-server",
    "vs code in the browser",
    "code-server docker",
    "remote vscode server",
    "cloud ide self hosted",
  ],
  title: "Self-host code-server, VS Code in your browser",
  summary: "Run code-server on a server you rent: VS Code in any browser, behind your Ployz login, with your files and extensions kept on a volume.",
  about: "code-server is VS Code running on a server, opened from any browser. You get the editor, terminal, extensions and Git, while the code and the compute stay on the server.\n\nIt suits you if you code from a laptop, tablet or a borrowed computer, or want a dev box with more power than your machine. This template keeps your home folder, with projects, settings and extensions, on a volume, and puts the editor behind your Ployz login instead of a shared password.",
  replaces: [
    {
      name: "GitHub Codespaces",
      url: "https://docs.github.com/en/billing/concepts/product-billing/github-codespaces",
      price: "$0.18 an hour for 2 cores, plus $0.07 per GB of storage a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pick a bigger server for heavy builds.",
  },
  firstSteps: [
    "Open your code-server address, shown on the service in the dashboard, and choose **Continue with Ployz**. The editor opens right away; code-server's own password is off.",
    "Open a terminal with **Terminal → New Terminal**, or choose **Clone Git Repository** on the Welcome page.",
    "Open your project folder and, when VS Code asks, trust it to turn on extensions and tasks. Keep your work under `/home/coder`, which is on the volume.",
  ],
  faqs: [
    {
      q: "Is self-hosted code-server free?",
      a: "Yes. code-server is open source under the MIT license, so you pay only for the server.",
    },
    {
      q: "Who can open my code-server?",
      a: "Only members of your Ployz organization. Every path of its public address asks for your Ployz login, and code-server's own password is off. Other services in the same project can reach it on its private address without a login, so run only services you trust beside it.",
    },
    {
      q: "Do my files and extensions survive a redeploy?",
      a: "Yes. The home folder `/home/coder`, with your projects, settings and extensions, is on a volume. Anything installed outside it, such as packages added with `sudo apt`, is gone after a redeploy.",
    },
    {
      q: "Can I install extensions?",
      a: "Yes, from the Extensions view. code-server uses the Open VSX registry, which has most popular extensions, but not Microsoft-only ones such as Live Share.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "postgres",
    "redis",
  ],
};

import { group, service, template, volume } from "../../src/helpers.ts";

const app = service("code-server", {
  image: "codercom/code-server:4.149.1",
  template: { id: "code-server", version: 2 },
  healthcheck: { path: "/healthz", port: 8080, timeoutSeconds: 60 },
  public: { port: 8080, login: true, appAuthOff: "`--auth none` turns code-server's own password off." },
  startCommand: ["--auth", "none"],
  replaceEntrypoint: false,
  env: {
  },
});

export default template({
  id: "code-server",
  version: 2,
  requires: ["login", "healthcheck_port"],
  appVersion: "4.149",
  name: "code-server",
  description: "VS Code in your browser, with your files and extensions on a volume.",
  category: "development",
  icon: "code-server",
  services: [app],
  volumes: [volume("code-server-data", [{ service: "code-server", path: "/home/coder" }], { sizeGb: 5 })],
  groups: [group("code-server", ["code-server"])],
});
