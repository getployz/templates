import { group, input, inputRef, postgres, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "waha" });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "waha" });

const app = service("waha", {
  image: "devlikeapro/waha:gows-2026.11.1",
  template: { id: "waha", version },
  healthcheck: { path: "/ping", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    WHATSAPP_DEFAULT_ENGINE: "GOWS",
    WAHA_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WAHA_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WAHA_API_KEY: inputRef("API_KEY"),
    WAHA_DASHBOARD_USERNAME: inputRef("DASHBOARD_USERNAME"),
    WAHA_DASHBOARD_PASSWORD: inputRef("DASHBOARD_PASSWORD"),
    WHATSAPP_SWAGGER_USERNAME: inputRef("DASHBOARD_USERNAME"),
    WHATSAPP_SWAGGER_PASSWORD: inputRef("DASHBOARD_PASSWORD"),
    WHATSAPP_SESSIONS_POSTGRESQL_URL: db.env.DATABASE_URL,
    WAHA_MEDIA_STORAGE: "S3",
    WAHA_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    WAHA_S3_REGION: s3.env.S3_REGION,
    WAHA_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    WAHA_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    WAHA_S3_BUCKET: "waha",
    WAHA_S3_FORCE_PATH_STYLE: "True",
    WAHA_S3_PROXY_FILES: "True",
    WAHA_PRINT_QR: "False",
    WAHA_HTTP_LOG_LEVEL: "debug",
  },
});

export default template({
  id: "waha",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2026.11",
  name: "WAHA",
  description: "WAHA, the self-hosted WhatsApp HTTP API: link a number by QR code, then send and receive messages over REST and webhooks.",
  category: "communication",
  icon: "waha",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "32 to 128 letters, numbers, dashes or underscores. Your apps send it in the X-Api-Key header, and the WAHA dashboard uses it to reach the API. Save it in your password manager.",
      minLength: 32,
      maxLength: 128,
      pattern: "[A-Za-z0-9_-]+",
    }),
    input.string("DASHBOARD_USERNAME", {
      label: "Dashboard username",
      hint: "The name you sign in to the WAHA dashboard and the API docs with. Letters, numbers, dots, dashes or underscores.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9._-]+",
    }),
    input.secret("DASHBOARD_PASSWORD", {
      label: "Dashboard password",
      hint: "At least 12 characters. You sign in to the WAHA dashboard and the API docs with it.",
      minLength: 12,
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("WAHA", ["waha", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["waha", "whatsapp", "whatsapp-api", "whatsapp-http-api", "messaging", "api", "chatbot"],
  website: "https://waha.devlike.pro",
  repository: "https://github.com/devlikeapro/waha",
  docs: "https://waha.devlike.pro/docs/overview/introduction/",
  author: "getployz",
  primaryKeyword: "waha whatsapp api self hosted",
  secondaryKeywords: [
    "waha docker",
    "self hosted whatsapp api",
    "whatsapp http api",
    "whatsapp rest api open source",
    "waha n8n",
  ],
  title: "Self-host WAHA, the open-source WhatsApp HTTP API",
  summary: "Run WAHA on PostgreSQL and S3 storage on a server you rent: link a WhatsApp number by QR code and send and receive messages over a REST API.",
  about:
    "WAHA (WhatsApp HTTP API) turns a WhatsApp number into a REST API. You start a session, scan its QR code with the WhatsApp app on your phone, and your programs can then send and receive text, images, files, voice notes, reactions and group messages for that number over HTTP, with webhooks for incoming events. It comes with a web dashboard to manage sessions and watch events, Swagger docs for every endpoint, and ready-made nodes for n8n.\n\nIt suits developers and small businesses building WhatsApp bots, notifications and support inboxes without a per-message gateway. Since version 2026.6, everything that used to be in the paid WAHA Plus (unlimited sessions, media, PostgreSQL and S3 storage, API keys) is in the free core image under the Apache 2.0 license.\n\nThis template runs WAHA with its GOWS engine, which speaks WhatsApp's protocol directly instead of driving a browser, so it needs little memory. It runs on an x86 (amd64) Server: WAHA builds its Arm image under separate tags. Sessions are saved in PostgreSQL and media in S3 storage (SeaweedFS), so the waha service keeps nothing on disk and a linked number survives a redeploy. The API needs the API key you choose at install, and the dashboard a username and password.",
  replaces: [
    {
      name: "Twilio WhatsApp",
      url: "https://www.twilio.com/en-us/whatsapp/pricing",
      price: "$0.005 per message on top of Meta's fees",
    },
    {
      name: "Green API",
      url: "https://green-api.com/en/pricing",
      price: "Billed per linked number each month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. WAHA with one GOWS session uses about 200 MB of memory.",
  },
  firstSteps: [
    "Open your WAHA address, shown on the waha service in the dashboard, and add `/dashboard` to it. Sign in with the dashboard username and password you chose at install.",
    "Under **Workers**, choose the edit (pencil) button on the **WAHA** row, paste the **API key** you chose at install and save. The worker turns connected.",
    "Under **Sessions**, choose **Start New**, then **Create & Start**. When the session shows **SCAN_QR_CODE**, choose its **Login** button to see the QR code, then on your phone open WhatsApp → **Linked devices** → **Link a device** and scan it. The session turns **WORKING**.",
    "Send your first message from your app: `POST /api/sendText` with the header `X-Api-Key: <your API key>` and the body `{\"session\": \"<session name>\", \"chatId\": \"<country code and number>@c.us\", \"text\": \"Hello\"}`. Every endpoint is listed, with a **Try it out** button, at your address itself.",
  ],
  faqs: [
    {
      q: "Is self-hosted WAHA free?",
      a: "Yes. WAHA is open source under the Apache 2.0 license, and since version 2026.6 every feature, including unlimited sessions, media and PostgreSQL storage, is in the free image. You pay only for the server. Messages sent through a linked number cost nothing extra.",
    },
    {
      q: "Who can reach my WAHA?",
      a: "Anyone can open its address, but every API call needs your API key in the `X-Api-Key` header, or WAHA answers 401. The dashboard and the API docs at the address itself ask for the dashboard username and password first. Only `/ping`, which the health check uses, answers without a key.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "WAHA is an API your apps, n8n flows and webhooks call with an API key, and a sign-in page in front of the address would block them. WAHA's own API key and dashboard password guard it instead.",
    },
    {
      q: "How do I get incoming messages?",
      a: "Give the session a webhook. In the dashboard, choose the session's **Configuration** (gear) button, add a webhook under **Webhooks** with your app's URL, and pick events such as `message`. WAHA then POSTs each incoming message to it as JSON. Media in a message comes as a link to your WAHA address, which needs the API key too.",
    },
    {
      q: "Does my WhatsApp number stay linked across redeploys?",
      a: "Yes. Each session's login keys are saved in PostgreSQL, so a redeploy or a move to another Server reconnects without a new QR code. Received media is stored in the s3 service. The waha service itself keeps nothing on disk.",
    },
    {
      q: "Can I connect it to n8n or Chatwoot?",
      a: "Yes. Deploy the n8n template in the same project and install WAHA's community node `@devlikeapro/n8n-nodes-waha` from n8n's **Settings** → **Community nodes**; give it your WAHA address and API key. WAHA also connects a session to Chatwoot as an inbox, from the session's **Apps** button in the dashboard.",
    },
    {
      q: "How do I change the API key or the dashboard password?",
      a: "Open the waha service in the dashboard, set a new value for `WAHA_API_KEY` (or `WAHA_DASHBOARD_PASSWORD` and `WHATSAPP_SWAGGER_PASSWORD`) under Variables, and deploy. Sessions and linked numbers stay as they are. Update the key in your apps, and in the WAHA dashboard with the edit (pencil) button on the **WAHA** worker.",
    },
    {
      q: "Is using an unofficial WhatsApp API allowed?",
      a: "WAHA links a number the way WhatsApp Web does, which WhatsApp's terms don't cover for automation, and WhatsApp can ban numbers that send spam or bulk messages. Use a number you can afford to lose, message people who expect it, and for sending at scale use Meta's official WhatsApp Business Platform instead.",
    },
    {
      q: "Why don't QR codes or requests show up in the logs?",
      a: "Anyone who scans a session's QR code links their phone to your session, so the template turns off printing it to the logs (`WAHA_PRINT_QR`); open it in the dashboard instead. Each request's log line can include an API key passed in the URL, so the template logs requests only at debug level (`WAHA_HTTP_LOG_LEVEL`).",
    },
    {
      q: "Does it run on an Arm Server?",
      a: "Not as installed. The template's `gows-` image is built for x86 (amd64) only, so it doesn't start on Arm Servers such as Hetzner's CAX line. WAHA publishes the Arm build under `gows-arm-` tags: on an Arm Server, set **Container image** on the waha service to the matching `devlikeapro/waha:gows-arm-` tag and deploy.",
    },
    {
      q: "How do updates work?",
      a: "WAHA publishes only full release tags such as `gows-2026.11.1`, so the template pins one. To update, set **Container image** on the waha service to a newer `gows-` tag from Docker Hub (`gows-arm-` on an Arm Server) and deploy. WAHA migrates its storage on start.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: ["n8n", "chatwoot", "evolution-api"],
};
