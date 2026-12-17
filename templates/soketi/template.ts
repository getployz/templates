import { group, input, inputRef, redis, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * Soketi shares connections, channel state, its cache and rate limits through Redis, so more than one replica serves the
 * same app; webhooks go through a Redis queue.
 */
const cache = redis("redis");

const app = service("soketi", {
  image: "quay.io/soketi/soketi:1.6-16-alpine",
  template: { id: "soketi", version },
  healthcheck: { path: "/ready", port: 6001, timeoutSeconds: 60 },
  public: { port: 6001 },
  env: {
    SOKETI_DEFAULT_APP_ID: { value: "app", exported: true },
    SOKETI_DEFAULT_APP_KEY: { value: inputRef("APP_KEY"), exported: true },
    SOKETI_DEFAULT_APP_SECRET: { value: inputRef("APP_SECRET"), exported: true },
    SOKETI_ADAPTER_DRIVER: "redis",
    SOKETI_CACHE_DRIVER: "redis",
    SOKETI_RATE_LIMITER_DRIVER: "redis",
    SOKETI_QUEUE_DRIVER: "redis",
    SOKETI_DB_REDIS_HOST: cache.env.REDISHOST,
    SOKETI_DB_REDIS_PORT: cache.env.REDISPORT,
    SOKETI_DB_REDIS_USERNAME: cache.env.REDISUSER,
    SOKETI_DB_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    PUSHER_HOST: { value: "${{ PLOYZ_PRIVATE_DOMAIN }}", exported: true },
    PUSHER_PORT: { value: "6001", exported: true },
  },
});

export default template({
  id: "soketi",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.6",
  name: "Soketi",
  description: "A Pusher-compatible WebSocket server for realtime apps, with Redis so it scales past one replica.",
  category: "development",
  icon: "soketi",
  inputs: [
    input.string("APP_KEY", {
      label: "App key",
      hint: "16 to 64 letters, numbers, dashes or underscores. Web pages send it to connect, so it isn't secret; your app's PUSHER_APP_KEY.",
      required: true,
      minLength: 16,
      maxLength: 64,
      pattern: "[A-Za-z0-9_-]+",
    }),
    input.secret("APP_SECRET", {
      label: "App secret",
      hint: "16 to 64 letters, numbers, dashes or underscores. Your server signs its requests with it; your app's PUSHER_APP_SECRET. Save it in your password manager.",
      minLength: 16,
      maxLength: 64,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [app, cache.service],
  volumes: cache.volumes,
  groups: [group("Soketi", ["soketi", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["soketi", "websockets", "pusher", "realtime", "laravel echo", "broadcasting", "pusher alternative"],
  website: "https://soketi.app",
  repository: "https://github.com/soketi/soketi",
  docs: "https://docs.soketi.app",
  author: "getployz",
  primaryKeyword: "soketi self hosted",
  secondaryKeywords: [
    "self host soketi",
    "soketi docker",
    "pusher alternative self hosted",
    "self hosted pusher",
    "laravel websockets server",
    "laravel echo server",
  ],
  title: "Self-host Soketi, a Pusher-compatible WebSocket server",
  summary: "Run Soketi on a server you rent: realtime WebSockets for Laravel Echo and any Pusher client, with no per-connection or per-message bill.",
  about:
    "Soketi is a WebSocket server that speaks the Pusher Channels protocol, built on uWebSockets.js. Your backend publishes events to it with any Pusher server library, and browsers and mobile apps receive them live with Pusher's own clients, such as pusher-js or Laravel Echo. It supports public, private and presence channels, client events and webhooks, so moving an app from Pusher is a change of host and keys.\n\nThis template runs Soketi with one app whose key and secret you choose at install, on its own https address that serves both the WebSocket connections and the HTTP API. Soketi keeps connections, presence and rate limits in a Redis service, so you can raise its replicas and every copy delivers to every client.",
  replaces: [
    {
      name: "Pusher Channels Startup",
      url: "https://pusher.com/channels/pricing/",
      price: "$49 a month for 500 connections and 1 million messages a day",
    },
    {
      name: "Pusher Channels Pro",
      url: "https://pusher.com/channels/pricing/",
      price: "$99 a month for 2,000 connections and 4 million messages a day",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "Soketi and Redis use about 150 MB of memory at rest, plus a few kilobytes per open connection. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Your Soketi address is on the **soketi** service in the dashboard. Soketi has no web interface or sign-in: opening the address shows `OK`, and clients connect with the app key you chose at install.",
    "In your web app, point the Pusher client at it: for pusher-js or Laravel Echo set `wsHost` to the address's hostname, without `https://`, `wsPort` and `wssPort` to `443`, `forceTLS: true`, `enabledTransports: ['ws', 'wss']`, the app key, and any `cluster` value, which Soketi ignores.",
    "On your server, configure the Pusher library with the app ID `app`, the app key and the app secret, host set to the address, port `443` and scheme `https`. In Laravel that's `PUSHER_APP_ID`, `PUSHER_APP_KEY`, `PUSHER_APP_SECRET`, `PUSHER_HOST`, `PUSHER_PORT` and `PUSHER_SCHEME` with `BROADCAST_CONNECTION=pusher`.",
    "Subscribe a page to a channel, trigger an event on it from your server, and it arrives in the browser at once.",
  ],
  faqs: [
    {
      q: "Is self-hosted Soketi free?",
      a: "Yes. Soketi is open source under the AGPL 3.0 license, with no limit on connections, channels or messages, so you pay only for the server.",
    },
    {
      q: "Who can use my Soketi?",
      a: "Anyone can open a connection with the app key, which your web pages hold, and listen on public channels. Private and presence channels need a signature from your server, and only requests signed with the app secret can publish events, so keep the secret on your server. There's no Ployz login in front, because browsers and servers connect with the app's keys instead.",
    },
    {
      q: "How does an app in the same project connect?",
      a: "Over the private network, without going through the public address. Add variables to your app: `PUSHER_APP_ID` with `${{ soketi.SOKETI_DEFAULT_APP_ID }}`, `PUSHER_APP_KEY` with `${{ soketi.SOKETI_DEFAULT_APP_KEY }}`, `PUSHER_APP_SECRET` with `${{ soketi.SOKETI_DEFAULT_APP_SECRET }}`, `PUSHER_HOST` with `${{ soketi.PUSHER_HOST }}`, `PUSHER_PORT` with `${{ soketi.PUSHER_PORT }}`, and `PUSHER_SCHEME` set to `http`. Browsers still use the public https address.",
    },
    {
      q: "Can I change the app key or secret later?",
      a: "Yes. On the soketi service under Variables, edit `SOKETI_DEFAULT_APP_KEY`, or for the secret delete `SOKETI_DEFAULT_APP_SECRET` and add it again as Sealed and Exported with the new value, then deploy. Apps that reference them get the new values when they deploy. Pages that are already open keep the old key and stay disconnected until they're reloaded with the new one.",
    },
    {
      q: "Does Soketi send webhooks?",
      a: "Yes, when channels become occupied or vacated, members join or leave presence channels, and clients send events. Add `SOKETI_DEFAULT_APP_WEBHOOKS` to the soketi service with a JSON list such as `[{\"url\":\"https://your-app/webhooks/soketi\",\"event_types\":[\"channel_occupied\",\"channel_vacated\"]}]` and deploy. Soketi signs each webhook with the app secret, as Pusher does.",
    },
    {
      q: "Can I run more than one Soketi?",
      a: "Yes. Raise the soketi service's replicas in the dashboard. Every copy shares channels, presence members and rate limits through the soketi-redis service, so an event published to any copy reaches clients on all of them.",
    },
    {
      q: "Is Soketi still maintained?",
      a: "Slowly. Its last release, 1.6.1, came out in March 2024 and runs on Node.js 16, and the Pusher protocol it speaks hasn't changed since. The template follows the `1.6` tag, so a new 1.6 release reaches you on your next deploy. If you'd rather run a server with recent releases and your app is on Laravel, Laravel Reverb speaks the same protocol, so the same client settings work.",
    },
    {
      q: "Can clients send events to each other?",
      a: "Not by default. To let clients trigger `client-` events on private and presence channels, as Pusher's client events do, add `SOKETI_DEFAULT_APP_ENABLE_CLIENT_MESSAGES` with `true` to the soketi service and deploy.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  pairsWith: ["redis"],
};
