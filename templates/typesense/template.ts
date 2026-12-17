import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["typesense", "search engine", "full-text search", "instant search", "algolia alternative", "vector search"],
  website: "https://typesense.org",
  repository: "https://github.com/typesense/typesense",
  docs: "https://typesense.org/docs/",
  author: "getployz",
  primaryKeyword: "typesense self hosted",
  secondaryKeywords: [
    "self host typesense",
    "typesense docker",
    "typesense server",
    "algolia alternative self hosted",
    "open source search engine",
  ],
  title: "Self-host Typesense: a fast, typo-tolerant search engine",
  summary: "Run Typesense, the open-source search engine, on a server you rent. Instant, typo-tolerant search for your app behind an API key, with no per-search bill.",
  about: "Typesense is a search engine written in C++. You create collections with a schema, index JSON documents into them, and search them as people type, with typo tolerance, filters, facets, sorting, synonyms and curation built in. It also does vector and hybrid search, and its InstantSearch adapter drops into search UIs built for Algolia.\n\nHosting it yourself suits you when a hosted search service bills by the search or the record, or your data already lives on your server. This template runs Typesense with the admin API key you choose at install and keeps its data on a volume. Apps in the same project connect over the private network, and its https address serves the HTTP API to anyone holding a key, so a browser can search with a search-only key you make from the admin key.",
  replaces: [
    {
      name: "Algolia Grow",
      url: "https://www.algolia.com/pricing",
      price: "Usage-based past 10,000 searches a month",
    },
    {
      name: "Typesense Cloud",
      url: "https://cloud.typesense.org/pricing",
      price: "From $21.60 a month for a 0.5 GB cluster",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Typesense keeps its whole index in memory, so plan about two to three times the size of the fields you index.",
  },
  firstSteps: [
    "Your Typesense address is on the **typesense** service in the dashboard. Typesense has no sign-in page or web interface: every request except `/health` needs the API key you chose at install, sent as the `X-TYPESENSE-API-KEY` header.",
    "Check it from your computer: `curl https://your-address/collections -H \"X-TYPESENSE-API-KEY: <your key>\"` answers `[]`, an empty list of collections.",
    "Create your first collection: `POST /collections` with `{\"name\": \"books\", \"fields\": [{\"name\": \"title\", \"type\": \"string\"}, {\"name\": \"year\", \"type\": \"int32\"}]}`. Index documents with `POST /collections/books/documents/import`, one JSON object per line, then search with `GET /collections/books/documents/search?q=hobit&query_by=title`; the typo still finds The Hobbit.",
    "In the app that indexes your data, add the variables `TYPESENSE_URL` with `${{ typesense.TYPESENSE_URL }}` and `TYPESENSE_API_KEY` with `${{ typesense.TYPESENSE_API_KEY }}`, then deploy it. For search in the browser, make a search-only key with `POST /keys` and use that, never the admin key.",
  ],
  faqs: [
    {
      q: "Is self-hosted Typesense free?",
      a: "Yes. Typesense is open source under the GPL 3.0 license, with no limit on collections, documents or searches, so you pay only for the server.",
    },
    {
      q: "Who can reach my Typesense?",
      a: "Anyone can reach its address, but every request except `/health` needs an API key, or Typesense answers `401`. The key you chose at install is the admin key, which can do everything; it's sealed, and only services in your project read it. Make narrower keys, such as a search-only key for one collection, with `POST /keys`.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Typesense is an API that apps and browsers call with API keys, so a sign-in page in front of it would block them. Its keys guard every collection instead.",
    },
    {
      q: "How do I search from a website without exposing the admin key?",
      a: "Make a search-only key with `POST /keys` and `{\"description\": \"Search\", \"actions\": [\"documents:search\"], \"collections\": [\"books\"]}`, and put that key in your front end with the https address on port 443. Typesense's InstantSearch adapter works with Algolia's InstantSearch widgets.",
    },
    {
      q: "How do I change the API key?",
      a: "On the typesense service under Variables, delete `TYPESENSE_API_KEY` and add it again as Sealed and Exported with the new key, then deploy. Apps that reference `${{ typesense.TYPESENSE_API_KEY }}` get the new key when they deploy. Keys you made with `POST /keys` keep working.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Typesense keeps its collections, documents and keys in `/data` on the typesense-data volume and loads them back into memory when it starts, so they stay across restarts and redeploys. A large index takes longer to load, and the service turns healthy only once it has.",
    },
    {
      q: "Does it work with Laravel Scout, DocSearch or LangChain?",
      a: "Yes. Laravel Scout, Typesense's DocSearch scraper, LangChain and LlamaIndex all have a Typesense driver that takes a host, port, protocol and API key. Use the private `TYPESENSE_URL` for apps in the same project, and the https address with port 443 for the rest.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: [
    "postgres",
    "mysql",
    "wordpress",
  ],
};

import { group, input, inputRef, template, typesense } from "../../src/helpers.ts";

const search = typesense("typesense", { apiKey: inputRef("API_KEY"), public: true, sizeGb: 5 });

export default template({
  id: "typesense",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "30.2",
  name: "Typesense",
  description: "A fast, typo-tolerant search engine with an HTTP API and an admin API key you choose.",
  kind: "database",
  category: "search",
  icon: "typesense",
  inputs: [
    input.secret("API_KEY", {
      label: "Admin API key",
      hint: "Your apps send this to index and search. Use at least 32 characters made of letters, digits, dashes and underscores.",
      minLength: 32,
      maxLength: 256,
      pattern: "[A-Za-z0-9_-]+",
    }),
  ],
  services: [search.service],
  volumes: search.volumes,
  groups: [group("Typesense", ["typesense"])],
});
