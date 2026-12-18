import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("n8n-mcp", {
  image: "ghcr.io/czlonkowski/n8n-mcp:2",
  template: { id: "n8n-mcp", version },
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    MCP_MODE: "http",
    NODE_ENV: "production",
    AUTH_TOKEN: inputRef("AUTH_TOKEN"),
    N8N_API_URL: inputRef("N8N_API_URL"),
    N8N_API_KEY: inputRef("N8N_API_KEY"),
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TRUST_PROXY: "1",
    N8N_MCP_TELEMETRY_DISABLED: "true",
  },
});

export default template({
  id: "n8n-mcp",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "n8n-MCP",
  description: "An MCP server that teaches Claude, Cursor and other AI assistants every n8n node, and lets them build and fix workflows in your n8n.",
  category: "ai",
  icon: "n8n-mcp",
  inputs: [
    input.secret("AUTH_TOKEN", {
      label: "Access token",
      hint: "At least 32 characters: letters, numbers, dashes (-) and underscores (_) only. Your AI assistant sends it to connect, so save it in your password manager.",
      minLength: 32,
      pattern: "[A-Za-z0-9_-]+",
    }),
    input.string("N8N_API_URL", {
      label: "n8n address",
      hint: "Optional. The address you open n8n at, starting with https://, such as https://n8n.example.com. With an API key, your assistant can create, edit and run workflows there.",
      pattern: "https://.+",
    }),
    input.secret("N8N_API_KEY", {
      label: "n8n API key",
      hint: "Optional. In n8n, open Settings → n8n API → Create an API key, and copy it.",
      required: false,
    }),
  ],
  services: [app],
  groups: [group("n8n-MCP", ["n8n-mcp"])],
});

export const meta: TemplateMeta = {
  tags: ["n8n-mcp", "n8n", "mcp", "model context protocol", "claude", "cursor", "ai agents", "workflows", "automation"],
  website: "https://www.n8n-mcp.com",
  repository: "https://github.com/czlonkowski/n8n-mcp",
  docs: "https://github.com/czlonkowski/n8n-mcp/blob/main/docs/HTTP_DEPLOYMENT.md",
  author: "getployz",
  license: "MIT",
  primaryKeyword: "n8n mcp server",
  secondaryKeywords: [
    "n8n-mcp self hosted",
    "n8n-mcp docker",
    "n8n mcp claude",
    "n8n mcp cursor",
    "build n8n workflows with ai",
    "deploy n8n-mcp",
  ],
  title: "Self-host n8n-MCP: let Claude and Cursor build your n8n workflows",
  summary: "Run n8n-MCP on your own server: an MCP server that gives AI assistants docs for every n8n node, and lets them create, validate and fix workflows in your n8n.",
  about:
    "n8n-MCP is a Model Context Protocol server for n8n. Connect it to Claude, Claude Code, Cursor, Windsurf or any other MCP client, and your assistant can look up more than 4,000 n8n nodes, core and community, with their properties, operations and real examples, search more than 2,000 workflow templates, and validate a workflow before you import it, so it stops guessing node settings.\n\nGive it your n8n's address and an API key, and it also works in your n8n: it lists, creates, edits, tests and repairs workflows, reads executions to debug a failed run, and manages folders, data tables and credentials. Without them it's a reference your assistant reads, and nothing touches your n8n.\n\nThis template runs the official `ghcr.io/czlonkowski/n8n-mcp` image in HTTP mode on an https address, locked with an access token you choose at install. It has no volume: the node and template library ships inside the image and updates with it. Anonymous usage statistics are turned off.",
  replaces: [
    {
      name: "n8n-MCP hosted",
      url: "https://www.n8n-mcp.com",
      price: "Free for 100 tool calls a day, paid plans beyond that",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and runs n8n-MCP next to n8n. Your AI assistant's subscription or API usage is billed separately.",
  },
  firstSteps: [
    "Once the deploy finishes, copy the address shown on the n8n-mcp service in the dashboard. Your MCP endpoint is that address followed by `/mcp`, such as `https://n8n-mcp.example.com/mcp`.",
    "Add it to your AI assistant as a remote MCP server over HTTP, with the header `Authorization: Bearer <your access token>`. In Cursor, that's an entry in `mcp.json` with `url` and `headers`; in Claude Code, `claude mcp add --transport http n8n-mcp <endpoint> --header \"Authorization: Bearer <token>\"`.",
    "Ask your assistant something like \"Which n8n node sends a Slack message, and what does it need?\" It answers with `search_nodes` and `get_node` from n8n-MCP instead of guessing.",
    "If you gave the template your n8n address and API key, ask it to \"build an n8n workflow that posts to Slack when a webhook is called\". It validates the workflow and creates it in your n8n, where it shows up under **Overview**, unpublished until you publish it.",
  ],
  faqs: [
    {
      q: "Is n8n-MCP free?",
      a: "Yes. n8n-MCP is open source under the MIT license, with no limit on tool calls when you host it yourself. You pay for the server; your AI assistant's plan or API usage is separate. n8n's own license applies to the n8n it talks to.",
    },
    {
      q: "Do I need n8n to use it?",
      a: "No. Without an n8n address and API key, n8n-MCP is a reference your assistant reads: node docs, properties, examples, community templates and workflow validation, which helps when you build in the n8n editor yourself. With them, your assistant can also create and change workflows in your n8n. To run n8n too, add the n8n template to the same project.",
    },
    {
      q: "How do I connect it to my n8n later?",
      a: "In n8n, open **Settings** → **n8n API** → **Create an API key** and copy it. Then open the n8n-mcp service in the dashboard, add the variables `N8N_API_URL`, with your n8n's https address, and `N8N_API_KEY`, with the key, under **Variables**, and deploy. Ask your assistant to run `n8n_health_check` to confirm it reaches n8n. n8n-MCP only reaches n8n over a public address, so use the one shown on your n8n service, not its private one.",
    },
    {
      q: "Can it break my workflows?",
      a: "It can change anything the API key can, so treat it like giving your assistant the n8n editor. Before it changes a workflow's nodes or connections, n8n-MCP saves a version of it, up to 10 per workflow, and your assistant can list, compare and roll back to them with `n8n_workflow_versions`. These versions live inside the n8n-mcp container and are cleared on each deploy, so they only cover changes since the last one. Don't edit a workflow in n8n while your assistant works on it: n8n-MCP writes the whole workflow back, so your edit would be lost. To let it only read, add a variable `DISABLED_TOOL_OPERATIONS` or `DISABLED_TOOLS` on the n8n-mcp service with the tools to turn off; the n8n-MCP README lists a read-only set.",
    },
    {
      q: "How is it different from n8n's built-in MCP server?",
      a: "n8n's own instance-level MCP server runs inside n8n and covers building, editing and running workflows that you mark **Available in MCP**. n8n-MCP runs beside n8n and talks to it through the public API: it reaches every workflow the API key can, creates and updates credentials, autofixes common workflow errors, reads failed executions, and works on older n8n versions too. Its node docs and validation work with no n8n at all. You can use both: give the n8n-mcp service a variable `N8N_MCP_ACCESS_TOKEN` with the token from n8n's **Settings** → **Instance-level MCP**, and n8n-MCP passes on the calls only n8n's server can answer.",
    },
    {
      q: "Who can use my n8n-MCP?",
      a: "Only clients that send your access token. Every MCP request needs `Authorization: Bearer <token>`, and n8n-MCP stops answering a client address that sends 20 wrong tokens within 15 minutes. The address itself only answers `/health` and a short JSON description without it. To change the token, set a new `AUTH_TOKEN` on the n8n-mcp service under **Variables**, deploy, and update your clients.",
    },
    {
      q: "Does it work with claude.ai and ChatGPT?",
      a: "It works with any MCP client that can send a bearer token header over HTTP: Claude Code, Claude Desktop through `mcp-remote`, Cursor, Windsurf, VS Code and others. claude.ai's and ChatGPT's web connectors sign in with OAuth, which n8n-MCP's self-hosted server doesn't offer, so use their desktop or code tools instead.",
    },
    {
      q: "How does it stay up to date with n8n's nodes?",
      a: "The node and template library is built into each n8n-MCP release, which tracks n8n's releases closely. The service runs the `ghcr.io/czlonkowski/n8n-mcp:2` tag, so each deploy picks up the newest 2.x release with the newest nodes. The service has no volume; a redeploy only clears n8n-MCP's own workflow backups, while your workflows stay in n8n.",
    },
  ],
  pairsWith: ["n8n", "mcphub", "litellm", "open-webui"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 15,
    services: {
      "n8n-mcp": 15,
    },
  },
};
