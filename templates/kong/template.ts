import { config, group, postgres, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "kong:3.9";
const managerDir = "/etc/kong/manager";

/**
 * The manager's public server, added to Kong's nginx through `nginx_http_include`: Kong Manager at the root and the Admin
 * API under `/api` on one address, so the browser reaches both behind one Ployz login with no cross-origin calls. The
 * Admin API and Kong Manager themselves listen only on the container's loopback.
 */
const managerConf = `server {
    listen 8080;
    server_name kong_manager_public;
    absolute_redirect off;
    access_log off;

    location = /api {
        proxy_pass http://127.0.0.1:8001/;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8001/;
    }

    location / {
        proxy_pass http://127.0.0.1:8002;
    }
}
`;

const db = postgres("postgres", { database: "kong" });

/** Both nodes read the same configuration from PostgreSQL; neither reports usage to Kong. */
const shared: Record<string, EnvInput> = {
  KONG_DATABASE: "postgres",
  KONG_PG_HOST: db.env.PGHOST,
  KONG_PG_PORT: db.env.PGPORT,
  KONG_PG_USER: db.env.PGUSER,
  KONG_PG_PASSWORD: db.env.PGPASSWORD,
  KONG_PG_DATABASE: db.env.PGDATABASE,
  KONG_STATUS_LISTEN: "0.0.0.0:8100",
  KONG_ANONYMOUS_REPORTS: "off",
};

/**
 * The gateway: proxies your APIs on its public address, with no Admin API or Kong Manager of its own. It runs Kong's
 * migrations before each deploy (each step does nothing when the database is current), and trusts the client address
 * and scheme that Ployz's proxy forwards from the private network.
 */
const gateway = service("kong", {
  image,
  template: { id: "kong", version },
  preDeployCommand: "kong migrations bootstrap && kong migrations up && kong migrations finish",
  preDeployTimeout: 600,
  healthcheck: { path: "/status/ready", port: 8100, timeoutSeconds: 120 },
  public: { port: 8000 },
  env: {
    ...shared,
    KONG_PROXY_LISTEN: "0.0.0.0:8000 reuseport backlog=16384",
    KONG_ADMIN_LISTEN: "off",
    KONG_ADMIN_GUI_LISTEN: "off",
    KONG_TRUSTED_IPS: "10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7",
    KONG_REAL_IP_HEADER: "X-Forwarded-For",
    KONG_REAL_IP_RECURSIVE: "on",
  },
});

/**
 * A second Kong node on the same database that proxies nothing: it serves the Admin API and Kong Manager, both behind
 * the Ployz login, since Kong Gateway OSS has no accounts or Admin API auth.
 */
const manager = service("manager", {
  image,
  after: ["kong"],
  healthcheck: { path: "/status/ready", port: 8100, timeoutSeconds: 120 },
  public: {
    port: 8080,
    login: true,
    appAuthOff:
      "Kong Gateway OSS has no accounts: its Admin API and Kong Manager answer anyone who reaches them (RBAC is Enterprise-only). The template serves both only on the manager's address, behind the Ployz login.",
  },
  env: {
    ...shared,
    KONG_PROXY_LISTEN: "off",
    KONG_ADMIN_LISTEN: "127.0.0.1:8001",
    KONG_ADMIN_GUI_LISTEN: "127.0.0.1:8002",
    KONG_ADMIN_GUI_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    KONG_ADMIN_GUI_API_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/api",
    KONG_NGINX_HTTP_INCLUDE: `${managerDir}/manager.conf`,
    KONG_NGINX_WORKER_PROCESSES: "1",
    KONG_ADMIN_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080/api", exported: true },
  },
});

export default template({
  id: "kong",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3.9",
  name: "Kong Gateway",
  description: "The open-source Kong API gateway with Kong Manager, on PostgreSQL: route, secure and rate-limit your APIs with plugins.",
  category: "development",
  icon: "kong",
  services: [gateway, manager, db.service],
  volumes: db.volumes,
  configs: [config("manager-nginx", [{ name: "manager.conf", content: managerConf }], [{ service: "manager", path: managerDir }])],
  groups: [group("Kong Gateway", ["kong", "manager", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["kong", "api gateway", "kong manager", "reverse proxy", "rate limiting", "api management", "postgres"],
  website: "https://konghq.com/products/kong-gateway",
  repository: "https://github.com/Kong/kong",
  docs: "https://developer.konghq.com/gateway/",
  author: "getployz",
  primaryKeyword: "kong gateway self hosted",
  secondaryKeywords: [
    "self host kong",
    "kong docker",
    "kong api gateway open source",
    "kong manager oss",
    "kong gateway postgres",
    "open source api gateway",
  ],
  title: "Self-host Kong Gateway with Kong Manager on your own server",
  summary: "Run the open-source Kong API gateway with Kong Manager and PostgreSQL on a server you rent. Route, secure and rate-limit your APIs from the browser.",
  about:
    "Kong Gateway is an API gateway built on NGINX. It sits in front of your APIs and microservices: you add each backend as a Gateway Service, give it Routes by path or host, and turn on plugins for key or JWT auth, rate limits, CORS, request and response transforms, caching, logging and metrics. Kong Manager is its web UI for all of this, and the Admin API does the same from scripts and tools such as decK.\n\nThis template runs Kong Gateway OSS 3.9, the open-source line, in database mode on PostgreSQL, split across two Kong nodes that share the database. The **kong** service is the gateway itself, on its own public address, and holds no admin endpoints. The **kong-manager** service serves Kong Manager and the Admin API on a second address behind your Ployz login, because the open-source edition has no accounts or Admin API auth of its own. Since the gateway node keeps nothing on disk, you can run more than one copy of it.",
  replaces: [
    {
      name: "Kong Konnect Plus",
      url: "https://konghq.com/pricing",
      price: "Usage-based: per gateway service and per million API requests",
    },
    {
      name: "AWS API Gateway",
      url: "https://aws.amazon.com/api-gateway/pricing/",
      price: "$3.50 per million REST API calls",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "Two Kong nodes and PostgreSQL use about 600 MB of memory between them on a 2 vCPU server. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open the address on the **kong-manager** service in the dashboard and choose **Continue with Ployz**. Kong Manager opens on its **Overview**; the open-source edition has no sign-in of its own.",
    "Under **Gateway Services**, choose **New Gateway Service**, give it a name and the **Upstream URL** of the API to put behind Kong, such as `https://httpbin.org`, or `http://<private address>:<port>` for an app in the same project, and choose **Save**.",
    "On the service's **Routes** tab, choose **New Route**, enter a path such as `/demo` and save. Open the address on the **kong** service plus `/demo/get` in your browser: Kong answers with your API's response.",
    "To require a key, open **Plugins** → **New Plugin** and enable **Key Authentication**, then add a consumer under **Consumers** and give it a key on its **Credentials** tab. Kong now refuses requests without `?apikey=` or an `apikey` header.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kong Gateway free?",
      a: "Yes. This template runs Kong Gateway OSS, the open-source edition under the Apache 2.0 license, with no limit on services, routes or requests, so you pay only for the server. Kong's Enterprise edition and its Konnect cloud add a developer portal, RBAC, OIDC and more plugins under a paid license.",
    },
    {
      q: "Why Kong 3.9 and not a newer version?",
      a: "3.9 is the newest open-source line. From 3.10, Kong publishes only the Enterprise image, which needs a paid license to change its configuration. Kong still ships security and bug fixes for 3.9, and the template follows the `kong:3.9` tag, so each deploy picks up the latest 3.9 patch.",
    },
    {
      q: "Who can change my gateway?",
      a: "People in your Ployz organization, through Kong Manager behind the Ployz login. The open-source edition has no users or roles, so everyone who signs in can change everything. Services running on your Servers can also reach the Admin API on the manager's private address without a login, so only run code you trust in the same Cluster.",
    },
    {
      q: "Who can call the APIs behind Kong?",
      a: "Anyone who can reach the kong service's address, unless you add an auth plugin. Kong's own plugins guard each route, such as Key Authentication, JWT, Basic Authentication or ACL, and Rate Limiting caps how often a consumer can call. There's no Ployz login on the gateway, because API clients can't sign in to one.",
    },
    {
      q: "How do I use the Admin API from scripts or decK?",
      a: "The Admin API is on the manager's address under `/api`, behind the Ployz login, so it's easiest to call from a service in the same project. Add a variable `KONG_ADMIN_URL` with `${{ kong-manager.KONG_ADMIN_URL }}` to that service (use the name as it shows on your canvas); it points at the Admin API on the private network. decK reads it with `--kong-addr`.",
    },
    {
      q: "Where does Kong keep its configuration?",
      a: "Every service, route, consumer, plugin and certificate is in the kong-postgres service. Both Kong nodes read it from there and pick up a change within about five seconds, so the kong and kong-manager services keep nothing on disk and a redeploy loses nothing. Kong runs its database migrations before every deploy of the kong service.",
    },
    {
      q: "Can Kong reach apps in the same project?",
      a: "Yes. Point a gateway service's URL at the app's private address, shown on the app in the dashboard, with the port it listens on, as `http://<private address>:<port>`. Kong sends the request over the private network, so the app doesn't need an address of its own.",
    },
    {
      q: "Does Kong see my visitors' IP addresses?",
      a: "Yes. Requests reach Kong through Ployz's HTTPS proxy, and the template tells Kong to trust the address and scheme that proxy forwards, so plugins such as Rate Limiting and IP Restriction see the real client address, and routes limited to HTTPS work.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: ["postgres", "hasura", "keycloak"],
};
