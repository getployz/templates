import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["evolution-api", "whatsapp", "whatsapp-api", "messaging", "api", "chatbot"],
  website: "https://evolution-api.com",
  repository: "https://github.com/EvolutionAPI/evolution-api",
  docs: "https://doc.evolution-api.com",
  author: "getployz",
  primaryKeyword: "evolution api self hosted",
  secondaryKeywords: [
    "evolution api docker",
    "self hosted whatsapp api",
    "whatsapp rest api",
    "evolution api n8n",
    "evolution api chatwoot",
  ],
  title: "Self-host Evolution API, the source-available WhatsApp API",
  summary: "Run Evolution API on PostgreSQL and Redis on a server you rent: connect WhatsApp numbers by QR code and send and receive messages over a REST API.",
  about: "Evolution API is a source-available REST API for WhatsApp. You create an instance, scan its QR code with the WhatsApp app on a phone, and your programs can then send and receive messages, media, reactions and group updates for that number over HTTP, with webhooks or a websocket for incoming events. It also speaks the official WhatsApp Business Cloud API, and connects straight to Chatwoot, Typebot, n8n, Dify and OpenAI bots.\n\nIt suits developers and agencies building WhatsApp bots, notifications and support inboxes without paying a per-message gateway. This template runs Evolution API with its Manager web UI on PostgreSQL for instances, messages and contacts, and Redis for the session cache, behind your Server's HTTPS. Managing instances and sending messages needs the API key you choose at install, or an instance's own token.",
  replaces: [
    {
      name: "Z-API",
      url: "https://www.z-api.io",
      price: "Billed per connected number each month",
    },
    {
      name: "Twilio WhatsApp",
      url: "https://www.twilio.com/en-us/whatsapp/pricing",
      price: "$0.005 per message on top of Meta's fees",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Evolution API address, shown on the evolution-api service in the dashboard, and add `/manager` to it. The Manager fills in your address as the server URL; enter the **API key** you chose at install as the global API key and choose **Login**.",
    "Choose **Instance +**, give the instance a name, keep the channel **Baileys**, and choose **Save**. A Baileys instance links a WhatsApp number the way WhatsApp Web does.",
    "Open the instance by its name, choose **Get QR Code**, then on your phone open WhatsApp → **Linked devices** → **Link a device** and scan it. The instance turns **Connected**.",
    "Send your first message from your app: `POST /message/sendText/<instance>` with the header `apikey: <your API key>` and the body `{\"number\": \"<country code and number>\", \"text\": \"Hello\"}`. To receive messages, set a webhook URL on the instance under **Events** → **Webhook**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Evolution API free?",
      a: "Yes. Evolution API is source-available under the Apache 2.0 license with extra terms on its branding, so you pay only for the server. Messages sent through a linked WhatsApp number cost nothing extra; the official WhatsApp Business Cloud API, if you use it, bills you through Meta.",
    },
    {
      q: "Who can reach my Evolution API?",
      a: "Anyone can open its address and the Manager's sign-in page, but managing instances and sending or reading messages needs your API key in the `apikey` header; without it Evolution API answers 401. Each instance also gets its own token, shown when you create it, which reaches only that instance. Give apps an instance token rather than the global API key when they need only one number.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Evolution API is an API your apps, n8n flows and Chatwoot call with an API key, and a sign-in page in front of the address would block them. The API key guards the API and the Manager instead.",
    },
    {
      q: "How do I change the API key?",
      a: "Open the evolution-api service in the dashboard, set a new value for `AUTHENTICATION_API_KEY` under Variables, and deploy. Instances, their tokens and linked numbers stay as they are.",
    },
    {
      q: "Does my WhatsApp number stay linked across redeploys?",
      a: "Yes. The session keys of each linked number are saved in PostgreSQL and Redis, not inside the container, so a redeploy or a move to another Server reconnects without a new QR code. The evolution-api service keeps nothing on disk.",
    },
    {
      q: "Can I connect it to n8n or Chatwoot?",
      a: "Yes. Deploy the n8n or Chatwoot template in the same project. In n8n, call your Evolution API address from an HTTP Request node with the `apikey` header, and point the instance's webhook at an n8n Webhook node. For Chatwoot, open the instance in the Manager, choose **Integrations** → **Chatwoot**, and enter your Chatwoot address, account ID and an agent's access token.",
    },
    {
      q: "Is using an unofficial WhatsApp API allowed?",
      a: "Baileys instances link a number the way WhatsApp Web does, which WhatsApp's terms don't cover for automation, and WhatsApp can ban numbers that send spam or bulk messages. For sending at scale, create the instance with the **WhatsApp Cloud API** channel instead, which uses Meta's official Business Platform and its own approval and pricing.",
    },
  ],
  license: "LicenseRef-Evolution-API-License",
  licenseNote: "Evolution API's license is Apache 2.0 with extra conditions, so it isn't OSI open source: you must keep its logo in its frontend and tell your admins, in your docs or settings, that the system uses Evolution API.",
  verified: "2026-12-16",
  pairsWith: [
    "n8n",
    "chatwoot",
    "postgres",
  ],
};

import { group, input, inputRef, postgres, redis, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "evolution" });
const cache = redis("redis");

const app = service("evolution-api", {
  image: "evoapicloud/evolution-api:v2.3.8",
  template: { id: "evolution-api", version: 4 },
  healthcheck: { path: "/manager/", port: 8080, timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    SERVER_PORT: "8080",
    SERVER_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    AUTHENTICATION_API_KEY: inputRef("API_KEY"),
    AUTHENTICATION_EXPOSE_IN_FETCH_INSTANCES: "true",
    DATABASE_PROVIDER: "postgresql",
    DATABASE_CONNECTION_URI: db.env.DATABASE_URL,
    DATABASE_CONNECTION_CLIENT_NAME: "evolution",
    DATABASE_SAVE_DATA_INSTANCE: "true",
    DATABASE_SAVE_DATA_NEW_MESSAGE: "true",
    DATABASE_SAVE_MESSAGE_UPDATE: "true",
    DATABASE_SAVE_DATA_CONTACTS: "true",
    DATABASE_SAVE_DATA_CHATS: "true",
    DATABASE_SAVE_DATA_LABELS: "true",
    DATABASE_SAVE_DATA_HISTORIC: "true",
    CACHE_REDIS_ENABLED: "true",
    CACHE_REDIS_URI: cache.env.REDIS_URL,
    CACHE_REDIS_SAVE_INSTANCES: "false",
    CACHE_LOCAL_ENABLED: "false",
    DEL_INSTANCE: "false",
    LANGUAGE: "en",
    LOG_LEVEL: "ERROR,WARN,INFO",
    LOG_COLOR: "false",
    LOG_BAILEYS: "error",
    TELEMETRY_ENABLED: "false",
    CHATWOOT_ENABLED: "true",
    TYPEBOT_ENABLED: "true",
    OPENAI_ENABLED: "true",
    DIFY_ENABLED: "true",
    N8N_ENABLED: "true",
    FLOWISE_ENABLED: "true",
  },
});

export default template({
  id: "evolution-api",
  version: 4,
  requires: ["healthcheck_port"],
  appVersion: "2.3",
  name: "Evolution API",
  description: "A source-available WhatsApp API: link numbers by QR code and send and receive messages over REST, with PostgreSQL and Redis.",
  category: "communication",
  icon: "evolution-api",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "Your apps send this in the apikey header, and you sign in to the Manager with it. Use a long random string.",
      minLength: 32,
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Evolution API", ["evolution-api", "postgres", "redis"])],
});
