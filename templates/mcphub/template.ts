import { group, hex, input, inputRef, postgres, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const appVersion = "1.3.15";

// Smart Routing keeps tool embeddings with pgvector, which this PostgreSQL build carries.
const db = postgres("postgres", { database: "mcphub", vectorchord: true });

/**
 * MCPHub only takes its credential key as the padded base64 of exactly 32 bytes, which no generator makes, so the
 * template generates 42 base64 characters and the start command adds the zero character and padding that complete
 * them. It sets the key only in MCPHub's own environment, which MCPHub keeps out of the STDIO servers it starts.
 *
 * MCPHub keeps servers, groups, users, keys and settings in PostgreSQL. `/app/data` holds what it still writes to
 * disk: uploaded MCPB bundles, Skills and the staging area, so it sits on a volume.
 */
const app = service("mcphub", {
  image: `samanhappy/mcphub:${appVersion}`,
  template: { id: "mcphub", version },
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  startCommand: [
    "sh",
    "-c",
    'export MCPHUB_CREDENTIAL_ENCRYPTION_KEY="${CREDENTIAL_KEY_BODY}A="; unset CREDENTIAL_KEY_BODY; exec node dist/index.js',
  ],
  env: {
    NODE_ENV: "production",
    DB_URL: db.env.DATABASE_URL,
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    JWT_SECRET: hex(32),
    CREDENTIAL_KEY_BODY: secret(42, "A-Za-z0-9+/"),
    INSTALL_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TRUST_PROXY: "1",
  },
});

export default template({
  id: "mcphub",
  version,
  requires: ["healthcheck_port"],
  appVersion,
  name: "MCPHub",
  description: "One MCP endpoint for all your MCP servers: add them in a dashboard, group them, and hand AI clients scoped keys, backed by PostgreSQL.",
  category: "ai",
  icon: "mcphub",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters. You sign in to MCPHub as admin with this password.",
      minLength: 12,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("mcphub-data", [{ service: "mcphub", path: "/app/data" }], { sizeGb: 2 }), ...db.volumes],
  groups: [group("MCPHub", ["mcphub", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["mcphub", "mcp", "model context protocol", "mcp gateway", "mcp proxy", "ai agents", "claude", "cursor"],
  website: "https://www.mcphub.app",
  repository: "https://github.com/samanhappy/mcphub",
  docs: "https://docs.mcphub.app",
  author: "getployz",
  license: "Apache-2.0",
  primaryKeyword: "mcphub self hosted",
  secondaryKeywords: [
    "mcphub docker",
    "mcp gateway self hosted",
    "mcp server proxy",
    "remote mcp server",
    "host mcp servers",
    "deploy mcphub",
  ],
  title: "Self-host MCPHub: one gateway for all your MCP servers",
  summary: "Run MCPHub on your own server: add MCP servers in a dashboard, group them, and connect Claude, Cursor and other AI clients to one https endpoint with keys.",
  about:
    "MCPHub is a gateway for Model Context Protocol servers. Instead of setting up each MCP server in every AI client on every laptop, you add them once in MCPHub's dashboard, as commands it runs itself (`npx` and `uvx` packages), remote servers over HTTP or SSE, or any OpenAPI or GraphQL service. Clients such as Claude Code, Claude Desktop, Cursor and VS Code then connect to one endpoint: `/mcp` for every server, `/mcp/<group>` for a group you put together, or `/mcp/<server>` for one.\n\nYou hand out keys instead of server credentials, each limited to the groups or servers it may use, and see every tool call in its activity log. Users get their own accounts and can bind their own credentials to a server. Smart Routing searches all your tools by meaning, so a client sees only the few it needs, once you connect an embeddings provider.\n\nThis template runs MCPHub on an https address with PostgreSQL (with pgvector for Smart Routing) for its servers, keys, users and settings, and a small volume for uploaded bundles and Skills.",
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Each MCP server MCPHub runs itself adds its own memory, often 50 to 150 MB.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the mcphub service in the dashboard. MCPHub opens on its sign-in page.",
    "Sign in with the username `admin` and the **Admin password** you chose when you installed the template.",
    "Go to **Servers** → **Add**. Name the server `fetch`, keep the type **STDIO**, set the command to `uvx`, choose **Add argument** and enter `mcp-server-fetch`, then choose **Add**. The fetch server is already in the image, so it turns **Online** within seconds.",
    "Go to **Settings** → **Access & Auth** → **Keys** → **Add key**, name it, keep the access at **All**, choose **Create**, and copy the key, which is shown only once.",
    "Add `https://<your address>/mcp` to your AI client as a remote HTTP MCP server with the header `Authorization: Bearer <your key>`, and ask it to fetch a web page. It calls MCPHub's `fetch-fetch` tool, and the call shows up under **Activity** with the key's name.",
  ],
  faqs: [
    {
      q: "Is MCPHub free?",
      a: "Yes. MCPHub is open source under the Apache 2.0 license, with no paid tier for the self-hosted version. You pay for your server, and for any paid APIs your MCP servers call.",
    },
    {
      q: "Which MCP servers can I add?",
      a: "Any of five kinds. **STDIO** servers are commands MCPHub runs inside its own container, usually an `npx` package for Node or a `uvx` package for Python, downloaded the first time they start. **Streamable HTTP** and **SSE** servers are remote ones MCPHub connects to by URL, with any headers they need. **OpenAPI** turns a REST API with an OpenAPI spec into MCP tools, and **GraphQL** turns queries you define into tools. The **Market** page lists ready-made servers to add.",
    },
    {
      q: "Who can reach my MCP servers?",
      a: "Only clients with a key. MCPHub refuses `/mcp` requests without a valid key from **Settings** → **Access & Auth** → **Keys**, and each key can be limited to some groups or servers. Clients that sign in with OAuth instead of a key are approved on MCPHub's own **Authorize Application** page, by someone with a MCPHub account. The dashboard needs an account. Anyone who can add a STDIO server runs commands inside the mcphub container, so give admin rights only to people you'd give a shell on it.",
    },
    {
      q: "Where are server credentials stored?",
      a: "Servers, groups, keys, users and settings are in PostgreSQL. API keys and tokens that users bind to a server are encrypted there with a key the template generated at install. Keep the `CREDENTIAL_KEY_BODY` variable it's made from as it is: a new value makes the stored credentials unreadable, and users must bind them again.",
    },
    {
      q: "How do I turn on Smart Routing?",
      a: "Open **Settings** → **Intelligence & Runtime** → **Smart Routing**. Enter an OpenAI-compatible base URL, API key, embedding model and its dimensions, such as OpenAI's `text-embedding-3-small` with 1536, or your own LiteLLM's, choose **Save**, then turn Smart Routing on. The database already has pgvector, so MCPHub indexes every tool right away. Clients that connect to `/mcp/$smart` then see two tools, `search_tools` and `call_tool`, instead of the whole list.",
    },
    {
      q: "I forgot the admin password. How do I get back in?",
      a: "The password you chose at install only creates the `admin` user on the first start; after that, MCPHub keeps passwords in its database. If another admin can sign in, they can set a new password under **Users**. Otherwise, use a key with access to **All**: send a `PUT` request to `https://<your address>/api/users/admin` with the header `Authorization: Bearer <key>` and the JSON body `{\"newPassword\": \"…\"}`. The new password needs at least 8 characters with a letter, a number and a symbol. Changing a password signs that user out everywhere.",
    },
    {
      q: "What is on the volume?",
      a: "The 2 GB mcphub-data volume holds what MCPHub keeps on disk: MCPB bundles you upload, Skills and files staged for download. Packages that STDIO servers download sit in the container and are fetched again after a redeploy, which slows their first start a little. Everything else is in PostgreSQL.",
    },
  ],
  pairsWith: ["n8n-mcp", "litellm", "open-webui", "n8n"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 248,
    services: {
      mcphub: 207,
      postgres: 41,
    },
    diskMb: 14,
  },
};
