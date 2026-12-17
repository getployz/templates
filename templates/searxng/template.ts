import type { TemplateMeta } from "../../src/meta.ts";
import { variants } from "../../src/helpers.ts";
import { searxng } from "./searxng.ts";

export const meta: TemplateMeta = {
  tags: ["searxng", "search", "metasearch", "privacy", "google-alternative", "searx", "valkey"],
  website: "https://docs.searxng.org",
  repository: "https://github.com/searxng/searxng",
  docs: "https://docs.searxng.org/admin/settings/index.html",
  author: "getployz",
  primaryKeyword: "searxng docker",
  secondaryKeywords: [
    "self host searxng",
    "searxng docker",
    "searxng docker compose",
    "searxng hosting",
    "deploy searxng",
    "private search engine",
  ],
  title: "Self-host SearXNG with Docker, the private metasearch engine",
  summary: "Run your own SearXNG on your server: search Google, Brave, DuckDuckGo and Wikipedia at once, with no tracking, behind your login or as a public instance.",
  about: "SearXNG is a free, open-source metasearch engine. When you search, your SearXNG server asks Google, Brave, DuckDuckGo, Wikipedia and many other engines for you and merges what they return into one page. The engines see your server, not you: no cookies, no search history, no profile and no ads.\n\nIt suits anyone who wants Google-quality results without being tracked, or a search API for their own tools. You can make it your browser's default search engine, and AI tools such as Open WebUI can use it for web search.\n\nThis template runs the official SearXNG image with its settings in a mounted `settings.yml`, on your domain with https. Pick a variant when you add it. **Private** (the default) keeps the instance for you and your team behind the Ployz login. **Public instance** opens it to everyone and turns on SearXNG's limiter and bot detection, backed by Valkey, as SearXNG's docs ask of public instances.",
  replaces: [
    {
      name: "Kagi Professional",
      url: "https://kagi.com/pricing",
      price: "$10 a month for unlimited private searches",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. SearXNG uses about 200 MB of memory, so it fits beside other apps on it.",
  },
  firstSteps: [
    "Open your SearXNG address, shown on the searxng service in the dashboard.",
    "On the **Private** variant, choose **Continue with Ployz** and sign in. The **Public instance** variant opens straight on the search page.",
    "Search for something. Each result shows the engines that returned it, and the response times are listed beside the results.",
    "Make it your browser's search engine: in Firefox, right-click the address bar and choose **Add \"SearXNG\"**; in Chrome, open **Settings** → **Search engine** → **Manage search engines** and activate SearXNG under **Inactive shortcuts**.",
    "Open **Preferences** to pick your engines, language, theme and safe search. They're saved in your browser, not on the server.",
  ],
  faqs: [
    {
      q: "Is self-hosted SearXNG free?",
      a: "Yes. SearXNG is open source under the AGPL-3.0 and has no paid tier. You pay your hosting provider for the server, and a small one is enough.",
    },
    {
      q: "SearXNG or searx: what's the difference?",
      a: "SearXNG began in 2021 as a fork of searx and is the more actively developed of the two, with more engines and frequent updates. Both send your query to other search engines without tracking you; most current guides and public instances use SearXNG, and this template runs its official image.",
    },
    {
      q: "Do I need Docker Compose to run SearXNG?",
      a: "No. This template is the setup you'd otherwise copy from SearXNG's `docker-compose.yml`: the official `searxng/searxng` image with your `settings.yml`, a generated secret key, the base URL set to your domain and, on the public variant, Valkey for the limiter. You deploy it from the dashboard, and Ployz adds https.",
    },
    {
      q: "Private or public instance: which should I pick?",
      a: "**Private** (the default) puts the Ployz login in front of SearXNG's public address, so only members of your Ployz organization can search there. Services in the same environment can still call it on its private address without a login. SearXNG has no accounts of its own, so this is how a personal instance stays personal. **Public instance** lets anyone search without signing in, which is how instances on searx.space run. It adds Valkey and turns on SearXNG's limiter, bot detection and link token, so scripts and scrapers get blocked before they get your server's address banned by Google or Brave.",
    },
    {
      q: "Why do I get \"Too Many Requests\" on the public instance?",
      a: "That's the limiter. It blocks clients that send too many searches in a short time or don't look like a browser, such as `curl` or scripts. Searching from a browser works. If you want to call SearXNG from a script or another app, use the Private variant and call it on its private address from a service in the same environment.",
    },
    {
      q: "Can Open WebUI or another app use SearXNG for web search?",
      a: "Yes, on the Private variant. It answers JSON on its private address, which other services in the same environment reach without the Ployz login. In Open WebUI, open **Admin Panel** → **Settings** → **Web Search**, pick **searxng** and set the query URL to `http://<searxng private address>:8080/search?q=<query>`, with the private address shown on the searxng service. The Public instance doesn't serve JSON, so scrapers can't use it as a free API.",
    },
    {
      q: "Why do some engines show a timeout or an error?",
      a: "Search engines sometimes slow down or block a server that sends them many searches, and SearXNG then skips that engine for a while. Your other engines still answer. **Preferences** → **Engines** turns engines on or off for you, and the **Stats** page shows how each one is doing.",
    },
    {
      q: "How do I change SearXNG's settings?",
      a: "Open the searxng-config config in the dashboard, edit `settings.yml` and deploy. It starts with `use_default_settings: true`, so you only write what you change, such as enabling an engine (`engines:` then `- name: bing` and `disabled: false`) or setting `general.instance_name`. The full list is in SearXNG's settings docs.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the searxng service in the dashboard and deploy. On the Private variant, turn on **Require Ployz login** on the new domain before you deploy: the login is set per domain, so a new domain is open until you do. SearXNG's base URL follows the service's main public domain, so the browser search engine points at it.",
    },
    {
      q: "How do I update SearXNG?",
      a: "SearXNG has no version numbers, only dated builds, so this template pins one build. Updates arrive as new versions of the template.",
    },
  ],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-11",
  pairsWith: ["open-webui", "ollama", "valkey"],
};

export default variants({
  default: "private",
  variants: {
    private: {
      name: "Private (Ployz login)",
      description: "Only members of your Ployz organization can search its public address. Serves JSON to apps in the same environment.",
      spec: searxng({ access: "private" }),
    },
    public: {
      name: "Public instance",
      description: "Anyone can search without signing in. Adds Valkey and turns on SearXNG's limiter and bot detection.",
      spec: searxng({ access: "public" }),
    },
  },
});
