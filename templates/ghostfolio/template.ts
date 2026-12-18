import { group, hex, postgres, redis, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["ghostfolio", "portfolio tracker", "investments", "wealth management", "stocks", "etf", "crypto", "postgres", "redis"],
  website: "https://ghostfol.io",
  repository: "https://github.com/ghostfolio/ghostfolio",
  docs: "https://github.com/ghostfolio/ghostfolio#self-hosting",
  author: "getployz",
  primaryKeyword: "ghostfolio docker",
  secondaryKeywords: [
    "self host ghostfolio",
    "ghostfolio docker compose",
    "ghostfolio self hosted",
    "open source portfolio tracker",
    "self hosted investment tracker",
    "stock portfolio tracker self hosted",
  ],
  title: "Self-host Ghostfolio with Docker, the open-source wealth tracker",
  summary: "Run Ghostfolio on PostgreSQL and Redis on a server you rent: track stocks, ETFs, crypto and cash across all your accounts, on your own server.",
  about:
    "Ghostfolio is an open-source wealth management app. You record what you buy and sell, from stocks, ETFs and bonds to crypto, precious metals and cash, across every broker and bank account you have, and Ghostfolio fetches market prices and shows your net worth, performance over time, allocation by asset class, region and sector, dividends and fees. It also has a FIRE calculator, an X-ray of your portfolio's risks, and import and export of your activities as CSV or JSON.\n\nIt suits anyone who invests through more than one place and wants one view of it without handing a broker login to a tracking service. Ghostfolio never connects to your broker: you add activities by hand or import a file. This template runs Ghostfolio's official image on PostgreSQL, with Redis for its cache and job queue, so the app service keeps no volume. Prices come from Yahoo Finance and CoinGecko, which need no key. The first person to sign up becomes the admin.",
  replaces: [
    {
      name: "Ghostfolio Premium",
      url: "https://ghostfol.io/en/pricing",
      price: "$48 a year",
    },
    {
      name: "Ghostfolio Max",
      url: "https://ghostfol.io/en/pricing",
      price: "$149 a year for up to 5 users",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Ghostfolio, PostgreSQL and Redis together use about 450 MB of memory.",
  },
  firstSteps: [
    "Open your Ghostfolio address, shown on the ghostfolio service in the dashboard, once the deploy finishes. The first start sets up the database, which takes under a minute.",
    "Choose **Get Started**, then **Create Account**. Tick that you understand a lost token can't be recovered and choose **Continue**. Ghostfolio has no passwords: it shows your **security token**, which is how you sign in. Choose **Copy to clipboard**, save it in your password manager, then choose **Create Account**. This first user is the admin.",
    "Open **Admin Control** in the top menu and switch off **User Signup** on its **Overview** tab, so nobody else who finds the address can make an account. Turn it back on for a moment when you want to add someone.",
    "Under **Portfolio** → **Activities**, choose **+** (the first time, the form opens on its own), keep **Buy**, search for a symbol such as `VTI` or `AAPL` and pick it, enter the date, quantity and unit price, and choose **Save**. Ghostfolio fetches the price history, and **Overview** now charts your portfolio's value and performance since that day.",
    "Under **Accounts**, rename **My Account** to your broker and add your other broker and bank accounts with their cash balance, then pick the account on each activity. **Portfolio** → **Allocations** now splits your holdings by account, asset class, region and sector.",
  ],
  faqs: [
    {
      q: "Is self-hosted Ghostfolio free?",
      a: "Yes. Ghostfolio is open source under the AGPL-3.0, and a self-hosted Ghostfolio has the features of Ghostfolio Premium, such as allocations, benchmarks and the FIRE calculator, with no limit on accounts or activities. You pay your hosting provider for the server. Ghostfolio's paid cloud plan adds managed hosting, support and a professional market data provider.",
    },
    {
      q: "What is the default Ghostfolio login?",
      a: "There isn't one, and Ghostfolio has no passwords. **Get Started** → **Create Account** makes a new user and shows its **security token** once, a long random string you sign in with under **Sign in**. The first user becomes the admin. Save the token in a password manager: Ghostfolio can't email it to you, and only an admin can make a new one for a user, under **Admin Control** → **Users**.",
    },
    {
      q: "Who can open my Ghostfolio?",
      a: "Anyone with the address sees Ghostfolio's landing page, and until you switch off **User Signup** on **Admin Control**'s **Overview** tab, anyone can make their own empty account there. They never see your portfolio, which only your token opens. Ghostfolio keeps its own users, and its API signs in with Ghostfolio's own tokens, so there's no Ployz login in front of it.",
    },
    {
      q: "Where do prices come from?",
      a: "Yahoo Finance for stocks, ETFs, funds and exchange rates, and CoinGecko for crypto, both without an API key. Ghostfolio gathers recent prices in the background every hour and stores them in PostgreSQL. **Admin Control** → **Market Data** shows what it has for each symbol and lets you gather it again. To raise CoinGecko's limits, set `API_KEY_COINGECKO_DEMO` on the ghostfolio service and deploy. To add another provider, set its key, such as `API_KEY_FINANCIAL_MODELING_PREP`, and list it in `DATA_SOURCES` with the defaults, such as `[\"COINGECKO\",\"FINANCIAL_MODELING_PREP\",\"MANUAL\",\"YAHOO\"]`, then deploy. A Ghostfolio Premium subscription also gives a self-hosted Ghostfolio an API key for its professional data provider.",
    },
    {
      q: "Can I import from my broker?",
      a: "Ghostfolio doesn't connect to brokers or banks. Under **Portfolio** → **Activities**, choose **Import Activities** to load a CSV or Ghostfolio JSON file; the CSV needs columns for date, symbol, type, quantity, unit price, fee and currency, so export from your broker and rename the columns to match. **Export Activities**, in the menu next to it, downloads everything as JSON, which a new Ghostfolio imports again.",
    },
    {
      q: "Can my family use the same Ghostfolio?",
      a: "Yes. Each person gets their own user with their own token and portfolio. Switch **User Signup** on under **Admin Control**, let them choose **Get Started** on your address, then switch it off again. **Admin Control** → **Users** lists everyone; an admin can delete a user or make a new token for one. To share a read-only view of your portfolio instead, add a public link under **My Ghostfolio** → **Access**.",
    },
    {
      q: "Where does Ghostfolio keep my data?",
      a: "Users, accounts, activities, settings and the market data Ghostfolio has gathered are in the postgres service. Redis holds only the cache and the job queue, so it can be emptied without losing anything. The template generates `ACCESS_TOKEN_SALT`, which Ghostfolio hashes every security token with, and `JWT_SECRET_KEY`, which signs sessions. Keep both: a new `ACCESS_TOKEN_SALT` makes every saved security token stop working.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the ghostfolio service in the dashboard and point its DNS at your server. `ROOT_URL` follows the first domain on the service, so links Ghostfolio makes move with it on the next deploy. Passkeys are tied to the address, so add the domain before you turn them on, or set them up again after.",
    },
    {
      q: "How do I back up Ghostfolio?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `ghostfolio-postgres-data` volume to it, hourly when it changes: see [Back up volumes](/docs/services/backups). Also export your activities now and then under **Portfolio** → **Activities** (the menu next to **Import Activities**), which gives you a file any Ghostfolio can import.",
    },
  ],
  pairsWith: ["firefly-iii", "actual", "postgres", "wallos"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 464,
    services: {
      ghostfolio: 405,
      postgres: 48,
      redis: 11,
    },
    diskMb: 15,
  },
};

const version = 1;

const db = postgres("postgres", { database: "ghostfolio" });
const cache = redis("redis");

const app = service("ghostfolio", {
  image: "ghostfolio/ghostfolio:3",
  template: { id: "ghostfolio", version },
  healthcheck: { path: "/api/v1/health", port: 3333, timeoutSeconds: 300 },
  public: { port: 3333 },
  env: {
    ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    ACCESS_TOKEN_SALT: hex(32),
    JWT_SECRET_KEY: hex(32),
  },
});

export default template({
  id: "ghostfolio",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3",
  name: "Ghostfolio",
  description: "An open-source wealth tracker for stocks, ETFs, crypto and cash across all your accounts, on PostgreSQL and Redis.",
  category: "productivity",
  icon: "ghostfolio",
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Ghostfolio", ["ghostfolio", "postgres", "redis"])],
});
