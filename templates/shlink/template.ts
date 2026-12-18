import { group, input, inputRef, postgres, redis, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "shlink" });
const cache = redis("redis");

const app = service("shlink", {
  image: "shlinkio/shlink:5.2",
  template: { id: "shlink", version },
  healthcheck: { path: "/rest/health", port: 8080, timeoutSeconds: 180 },
  public: { port: 8080 },
  env: {
    DEFAULT_DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    IS_HTTPS_ENABLED: "true",
    INITIAL_API_KEY: { value: inputRef("API_KEY"), exported: true },
    GEOLITE_LICENSE_KEY: inputRef("GEOLITE_LICENSE_KEY"),
    DB_DRIVER: "postgres",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_NAME: db.env.PGDATABASE,
    DB_USER: db.env.PGUSER,
    DB_PASSWORD: db.env.PGPASSWORD,
    REDIS_SERVERS: cache.env.REDIS_URL,
  },
});

const web = service("web", {
  image: "shlinkio/shlink-web-client:4.9",
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 60 },
  public: {
    port: 8080,
    login: true,
    appAuthOff:
      "The web client has no accounts of its own. It hands the Shlink API key to every visitor in its servers.json, so the Ployz login is its only sign-in.",
  },
  env: {
    SHLINK_SERVER_NAME: "Shlink",
    SHLINK_SERVER_URL: `https://${ref("shlink", "PLOYZ_PUBLIC_DOMAIN")}`,
    SHLINK_SERVER_API_KEY: ref("shlink", "INITIAL_API_KEY"),
  },
});

export default template({
  id: "shlink",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "5.2",
  name: "Shlink",
  description: "Self-hosted URL shortener with its web client: short links on your own domain, QR codes and visit stats, on PostgreSQL and Redis.",
  category: "productivity",
  icon: "shlink",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "The key the web client and your other apps use to manage links. At least 32 characters, using only letters, digits, dashes and underscores. Keep it in your password manager.",
      minLength: 32,
      maxLength: 128,
      pattern: "[A-Za-z0-9_-]+",
    }),
    input.secret("GEOLITE_LICENSE_KEY", {
      label: "MaxMind GeoLite2 license key",
      hint: "Optional. A free key from maxmind.com lets Shlink show the country and city of each visit. Leave it empty to skip locations.",
      required: false,
    }),
  ],
  services: [app, web, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Shlink", ["shlink", "web", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["shlink", "url shortener", "short links", "qr codes", "link analytics", "bitly alternative", "postgres"],
  website: "https://shlink.io",
  repository: "https://github.com/shlinkio/shlink",
  docs: "https://shlink.io/documentation/",
  author: "getployz",
  primaryKeyword: "shlink self hosted",
  secondaryKeywords: [
    "self hosted url shortener",
    "shlink docker",
    "shlink web client",
    "bitly alternative",
    "open source url shortener",
  ],
  title: "Self-host Shlink, the open-source URL shortener",
  summary: "Run Shlink and its web client on PostgreSQL and Redis on a server you rent: short links on your own domain, QR codes and visit stats.",
  about:
    "Shlink is an open-source URL shortener. You turn long links into short ones on your own domain, with custom slugs, tags, QR codes, expiry dates and per-device redirects, and Shlink counts every visit with its referrer, browser and, with a free MaxMind key, location. Everything goes through its REST API, so scripts, browser extensions and other apps can create links too.\n\nIt suits a team or business that wants Bitly-style links and stats without a monthly plan or a third party between its links and its visitors. This template runs Shlink on PostgreSQL with Redis for its cache and locks, and adds Shlink's own web client behind the Ployz login, already connected to your Shlink with the API key you choose at install.",
  replaces: [
    {
      name: "Bitly Core",
      url: "https://bitly.com/pages/pricing",
      price: "$10 a month billed yearly",
    },
    {
      name: "Rebrandly Essentials",
      url: "https://www.rebrandly.com/pricing",
      price: "$8 a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open the web client's address, shown on the shlink-web service in the dashboard, once the deploy finishes, and choose **Continue with Ployz**.",
    "The web client opens on **Welcome!** with your Shlink server, already connected with the API key you chose at install. Choose **Shlink** to open it.",
    "Choose **Create short URL**, paste a long URL, optionally add a custom slug, title or tags, and choose **Save**. Shlink shows the short URL on the shlink service's address.",
    "Open the short URL in a private window. It redirects to the long URL, and the visit shows under the link's **Visits** within seconds.",
  ],
  faqs: [
    {
      q: "Is self-hosted Shlink free?",
      a: "Yes. Shlink and its web client are open source under the MIT license, with no limit on links or visits, so you pay only for the server.",
    },
    {
      q: "Why are there two addresses?",
      a: "The **shlink** service's address is your short-link domain: every short URL lives there, and its REST API answers under `/rest`. It's public with no Ployz login, because anyone must be able to follow your links, and the API asks for your API key. The **shlink-web** service's address is the web client, the app you use to manage links. It sits behind the Ployz login, because it hands your API key to whoever opens it.",
    },
    {
      q: "How do I use my own short domain?",
      a: "Add the domain to the shlink service in the dashboard and deploy. `DEFAULT_DOMAIN` follows the service's first domain, so new short URLs use it, and short URLs made before keep working on both addresses while the old one stays on the service. Shlink can also serve more than one domain: point another domain at the shlink service and pick it as the domain when you create a link.",
    },
    {
      q: "How do I connect other apps, like a browser extension?",
      a: "Give them your shlink service's address and the API key you chose at install. Shlink's REST API is documented at [api-spec.shlink.io](https://api-spec.shlink.io); send the key in the `X-Api-Key` header.",
    },
    {
      q: "How do I see where visitors come from?",
      a: "Shlink records each visit's referrer, browser and operating system out of the box. For the country and city, create a free account at [maxmind.com](https://www.maxmind.com/en/geolite2/signup), generate a GeoLite2 license key, and enter it at install, or set `GEOLITE_LICENSE_KEY` on the shlink service as a Sealed variable and deploy. Shlink downloads the GeoLite2 database and locates new visits. Shlink anonymizes visitors' IP addresses before it stores them.",
    },
    {
      q: "What happens when someone opens a link that doesn't exist?",
      a: "They see Shlink's plain 404 page, and so does anyone who opens the bare short domain. To send them somewhere else, set `DEFAULT_INVALID_SHORT_URL_REDIRECT`, `DEFAULT_BASE_URL_REDIRECT` or `DEFAULT_REGULAR_404_REDIRECT` on the shlink service to a URL and deploy, or set per-domain redirects in the web client under **Manage domains**.",
    },
    {
      q: "Where does Shlink keep my data?",
      a: "Links, tags, domains and visits are in PostgreSQL on the postgres service's volume. Redis holds only Shlink's cache and locks, and neither the shlink nor the web service keeps anything on disk, so you can redeploy or move them freely. Ployz snapshots the database volume before each deploy and hourly when it changes.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  pairsWith: ["umami", "plausible", "n8n", "zipline"],
};
