import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, service, template, volume } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["node-red", "automation", "low-code", "iot", "flows", "integration"],
  website: "https://nodered.org",
  repository: "https://github.com/node-red/node-red",
  docs: "https://nodered.org/docs/",
  author: "getployz",
  primaryKeyword: "node-red docker",
  secondaryKeywords: [
    "self host node-red",
    "node-red hosting",
    "node-red docker compose",
    "deploy node-red",
    "node-red cloud",
    "node-red http endpoint",
  ],
  title: "Self-host Node-RED with Docker, behind your Ployz login",
  summary: "Run Node-RED on a server you rent, with its editor behind your Ployz login and an https address where your flows' HTTP endpoints answer.",
  about:
    "Node-RED is a low-code tool for wiring together devices, APIs and online services. You drag nodes onto a canvas in the browser, connect them into flows, and Node-RED runs them on events: an HTTP request, an MQTT message, a timer or a webhook. Thousands of community nodes cover home automation, industrial protocols, databases and AI services, and a Function node runs your own JavaScript.\n\nThis template runs the official Node-RED image with your flows, credentials and installed nodes on a volume. Node-RED's editor has no login of its own, so the template puts it behind your Ployz login, and serves the HTTP endpoints your flows define under `/api` on the same address, open to the services that call them.",
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Node-RED uses about 100 MB on its own.",
  },
  firstSteps: [
    "Open your Node-RED address, shown on the node-red service in the dashboard, and choose **Continue with Ployz**. The editor opens with no second sign-in. Answer Node-RED's update-notifications question and close or follow its tour of what's new. The note on **Flow 1** about mounting `/data` comes from the Docker image; `/data` is already on a volume here, so you can delete it.",
    "Drag an **http in** node onto the canvas, double-click it, set **Method** to GET and **URL** to `/hello`, and choose **Done**. Add a **template** node, double-click it and replace its text with `Hello from Node-RED`, then add an **http response** node, and wire the three together. The http in node now reads `[get] /api/hello`.",
    "Choose **Deploy** in the top right. Your flows are saved on the volume and start running.",
    "Open `https://<your address>/api/hello` in a new tab, or call it from any service. Every **http in** node answers under `/api`, without the Ployz login.",
  ],
  faqs: [
    {
      q: "Is self-hosted Node-RED free?",
      a: "Yes. Node-RED is open source under the Apache 2.0 license, a project of the OpenJS Foundation. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my Node-RED editor?",
      a: "Only members of your Ployz organization. Node-RED ships with no editor login (its `adminAuth` setting is unset), so the template puts every path except `/api` behind your Ployz login, and the editor opens after **Continue with Ployz** with no second sign-in. Other services in the same project can reach the editor on its private address without that login, so run only services you trust beside it.",
    },
    {
      q: "Why do my HTTP endpoints start with /api?",
      a: "The template sets Node-RED's `httpNodeRoot` to `/api`, so an **http in** node with the URL `/hello` answers at `https://<your address>/api/hello`. Paths under `/api` skip the Ployz login, so webhooks, devices and other apps can call your flows, while the editor and its admin API stay behind it. Anything else a flow serves over HTTP lands under `/api` too, such as WebSocket nodes and Node-RED Dashboard pages, so it's public. Check callers in the flow, for example with a token in a header, before you act on a request.",
    },
    {
      q: "Do my flows and installed nodes survive a redeploy?",
      a: "Yes. The node-red service keeps `/data` on a volume: your flows, encrypted credentials, editor settings and every node you install from **Manage palette**. The template generates the key that encrypts credentials, `NODE_RED_CREDENTIAL_SECRET`; keep it, or Node-RED can't read the credentials it saved.",
    },
    {
      q: "Can I install extra nodes?",
      a: "Yes. Open the menu in the top right, choose **Manage palette** → **Install**, and search for a node. Node-RED installs it into `/data` on the volume, so it stays after a redeploy.",
    },
    {
      q: "Can I change Node-RED's settings?",
      a: "The template's settings live in the `node-red-settings` config, mounted at `/config/settings.js`. It starts from Node-RED's default settings and changes only the port, `httpNodeRoot` and the credential key. Edit the config in the dashboard and deploy to change more, such as `httpStatic` or `functionGlobalContext`. If you move `httpNodeRoot`, change the open path on the service's login to match.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the node-red service in the dashboard and point its DNS at your server. A domain you add later doesn't copy the generated address's login, so turn on **Require Ployz login** on it and set **Open paths** to `/api/*` under **Login options**, or the editor is open to anyone on that domain. Your endpoints then answer at `https://<your domain>/api/…`.",
    },
    {
      q: "How do I back up Node-RED?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the node-red volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). You can also export flows from the editor's menu with **Export**, as JSON you can import into any Node-RED.",
    },
  ],
  pairsWith: ["n8n", "grafana", "ntfy"],
  license: "Apache-2.0",
  verified: "2026-12-17",
};

const version = 1;

const settings = `const defaults = require("/usr/src/node-red/node_modules/node-red/settings.js");

module.exports = {
  ...defaults,
  uiPort: 1880,
  httpNodeRoot: "/api",
  credentialSecret: process.env.NODE_RED_CREDENTIAL_SECRET,
};
`;

const app = service("node-red", {
  image: "nodered/node-red:5",
  template: { id: "node-red", version },
  startCommand: ["--settings", "/config/settings.js"],
  replaceEntrypoint: false,
  healthcheck: { path: "/settings", port: 1880, timeoutSeconds: 120 },
  public: {
    port: 1880,
    login: { open: ["/api/*"] },
    appAuthOff:
      "Node-RED ships with `adminAuth` unset, so its editor and admin API have no login of their own. The Ployz login guards them; only the flows' HTTP endpoints under `httpNodeRoot` (`/api`) are open.",
  },
  env: {
    NODE_RED_CREDENTIAL_SECRET: hex(32),
  },
});

export default template({
  id: "node-red",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "5",
  name: "Node-RED",
  description: "Low-code flows for APIs, devices and online services, with the editor behind your Ployz login and HTTP endpoints open under /api.",
  category: "automation",
  icon: "node-red",
  services: [app],
  volumes: [volume("node-red-data", [{ service: "node-red", path: "/data" }])],
  configs: [config("settings", [{ name: "settings.js", content: settings }], [{ service: "node-red", path: "/config" }])],
  groups: [group("Node-RED", ["node-red"])],
});
