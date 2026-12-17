import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["meilisearch", "search", "full-text search", "api"],
  website: "https://www.meilisearch.com",
  repository: "https://github.com/meilisearch/meilisearch",
  docs: "https://www.meilisearch.com/docs",
  author: "getployz",
  primaryKeyword: "meilisearch self hosted",
  secondaryKeywords: [
    "self host meilisearch",
    "meilisearch docker",
    "meilisearch hosting",
    "algolia alternative",
  ],
  title: "Self-host Meilisearch on your own server",
  summary: "Run Meilisearch, the fast open-source search engine, on a server you rent. Typo-tolerant search for your app without a per-search bill.",
  about: "Meilisearch is a search engine with an HTTP API. You send it JSON documents, and it answers search-as-you-type queries in milliseconds, with typo tolerance, filters, facets and sorting.\n\nHosting it yourself suits you when a hosted search service charges per search or per record and your app already runs on a server. This template runs Meilisearch in production mode with a generated master key and its index on a volume. Apps in the same project connect over the private network, and its https address lets a website search it directly with a search-only key.",
  replaces: [
    {
      name: "Meilisearch Cloud, XS instance",
      url: "https://www.meilisearch.com/pricing",
      price: "From $20 a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Your Meilisearch address is on the meilisearch service in the dashboard. Meilisearch has no sign-in page: reading and changing data takes an API key, and opening the address shows `{\"status\":\"Meilisearch is running\"}`.",
    "In the app that indexes your data, add the variables `MEILI_URL` with the value `${{ meilisearch.MEILI_URL }}` and `MEILI_MASTER_KEY` with `${{ meilisearch.MEILI_MASTER_KEY }}`, then deploy it.",
    "From your app, add documents to an index with the Meilisearch client, such as `client.index(\"movies\").addDocuments(docs)`.",
    "For search in a browser, have your app make a search key for just the index the page searches (`POST /keys` with `actions: [\"search\"]` and that index) and give it to the page with your public Meilisearch address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Meilisearch free?",
      a: "Yes. Meilisearch Community Edition is open source under the MIT license, so you pay only for the server.",
    },
    {
      q: "Who can reach my Meilisearch?",
      a: "Anyone can reach its address, but reading or changing data takes a valid API key; only the status endpoints `/` and `/health` answer without one. The master key is generated at install and sealed, and only services in your project read it. Give browsers a search key limited to the indexes they may search, never the master key.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Meilisearch is an API that apps and browsers call with their own API keys, so a sign-in page in front of it would block them. Its API keys guard reading and changing data instead.",
    },
    {
      q: "How does my app connect to Meilisearch?",
      a: "Give your app the variables `MEILI_URL` with `${{ meilisearch.MEILI_URL }}`, its private address, and `MEILI_MASTER_KEY` with `${{ meilisearch.MEILI_MASTER_KEY }}`. Use the master key only on your server, to add documents and make keys.",
    },
    {
      q: "Does the index survive a redeploy?",
      a: "Yes. Meilisearch keeps its data on a volume, so indexes and keys stay across restarts and redeploys.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "postgres",
    "mysql",
    "mongodb",
  ],
};

import { group, meilisearch, template } from "../../src/helpers.ts";

const search = meilisearch("meilisearch", { public: true, sizeGb: 2 });

export default template({
  id: "meilisearch",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "1.60",
  name: "Meilisearch",
  description: "A fast, typo-tolerant search engine with an HTTP API and API keys.",
  kind: "database",
  category: "search",
  icon: "meilisearch",
  services: [search.service],
  volumes: search.volumes,
  groups: [group("Meilisearch", ["meilisearch"])],
});
