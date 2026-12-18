import { group, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["languagetool", "grammar checker", "spell checker", "proofreading", "grammarly alternative", "writing"],
  website: "https://languagetool.org",
  repository: "https://github.com/languagetool-org/languagetool",
  docs: "https://dev.languagetool.org/http-server",
  author: "getployz",
  primaryKeyword: "languagetool self hosted",
  secondaryKeywords: [
    "self host languagetool",
    "languagetool docker",
    "languagetool server",
    "languagetool custom server",
    "grammarly alternative self hosted",
    "open source grammar checker",
  ],
  title: "Self-host LanguageTool, the open-source grammar checker",
  summary: "Run your own LanguageTool server on a server you rent and point the browser extension, Office and LibreOffice add-ins at it. Your texts stay on your server.",
  about:
    "LanguageTool is an open-source grammar, style and spell checker for more than 30 languages, including English, German, French, Spanish, Dutch, Portuguese and Polish. It catches mistakes a plain spell checker misses, such as wrong word order, agreement errors, missing commas and words that are easy to confuse.\n\nThe LanguageTool browser extension, the Word, Google Docs and LibreOffice add-ins and many editor plugins can check your writing on your own server instead of LanguageTool's cloud. This template runs that server: the LanguageTool HTTP API on an https address, with fastText for detecting the language. It has no web page, accounts or data of its own; you paste its address into the extension's settings, and every text you check goes to your server and nowhere else.",
  replaces: [
    {
      name: "Grammarly Pro",
      url: "https://www.grammarly.com/pro",
      price: "$12 a member a month, billed annually",
    },
    {
      name: "LanguageTool Premium",
      url: "https://languagetool.org/premium",
      price: "$69.90 a year",
    },
  ],
  minServer: {
    cpus: 1,
    memoryGb: 2,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. LanguageTool's Java heap is capped at 1.5 GB by default.",
  },
  firstSteps: [
    "Find your LanguageTool address, shown on the languagetool service in the dashboard. Opening `/v2/languages` on it lists the languages your server checks.",
    "Install the LanguageTool extension for Chrome, Edge or Firefox. Open its settings, expand **Advanced settings (only for professional users)**, choose **Other server**, enter your address followed by `/v2`, such as `https://languagetool-abc.example.com/v2`, and choose **Save**.",
    "Type a sentence with a mistake, such as `This are a test.`, into a text box on any page. The first time, the extension asks you to confirm that it sends your text to your server; choose **Okay, got it**. LanguageTool then underlines the mistakes, and clicking one shows the fix.",
  ],
  faqs: [
    {
      q: "Is self-hosted LanguageTool free?",
      a: "Yes. LanguageTool is open source under the [LGPL-2.1](https://github.com/languagetool-org/languagetool/blob/master/COPYING.txt), and its server has no account, character limit or paid tier. You pay your hosting provider for the server. Premium-only checks and the AI rewriting of LanguageTool's paid plans aren't in the open-source server.",
    },
    {
      q: "Who can use my LanguageTool server?",
      a: "Anyone who knows its address. LanguageTool has no accounts or API keys, and the browser extension and add-ins can't sign in to a Ployz login, so the template leaves the API open, like LanguageTool's own public server. Nobody can read what others checked: LanguageTool keeps no texts, and its log records each check's length and language, plus the sender's address and browser when a request fails. If strangers start using it, add `langtool_requestLimit` and `langtool_requestLimitPeriodInSeconds` to the service's variables in the dashboard to cap requests per address, together with `langtool_trustXForwardForHeader` set to `true` so the limit counts each visitor rather than the proxy.",
    },
    {
      q: "Are my texts sent to LanguageTool's cloud?",
      a: "No. Once the extension points at your server, it sends the texts you check there only. The server checks them in memory and doesn't store them or pass them on.",
    },
    {
      q: "Which apps can use my server?",
      a: "The LanguageTool extension for Chrome, Edge and Firefox, the LibreOffice and Microsoft Word add-ins, Thunderbird, and editor plugins for Obsidian, VS Code (LTeX), Vim and others. Each has a custom or local server setting; enter your address followed by `/v2`. Apps for macOS, Windows and iOS that sign in to a LanguageTool account use LanguageTool's cloud instead.",
    },
    {
      q: "What are n-grams, and does this template include them?",
      a: "N-gram data is a large word-frequency dataset that helps LanguageTool catch words that are easy to confuse, such as their and there. It isn't included: the English set alone is a 9 GB download that unpacks to about 15 GB. Without it, LanguageTool still runs its standard grammar, style and spelling checks; only the rules that need n-gram data, such as their/there confusion, are skipped.",
    },
    {
      q: "Why is the first check slow?",
      a: "LanguageTool loads each language's rules the first time someone checks a text in it, which takes a few seconds. Later checks in that language answer in well under a second.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add your domain to the languagetool service in the dashboard and deploy, then change the server address in the extension's settings.",
    },
  ],
  license: "LGPL-2.1-or-later",
  verified: "2026-12-16",
  pairsWith: ["nextcloud", "outline", "searxng", "weblate", "tolgee"],
};

const app = service("languagetool", {
  image: "meyay/languagetool:6.8",
  template: { id: "languagetool", version: 2 },
  healthcheck: { path: "/v2/healthcheck", port: 8081, timeoutSeconds: 120 },
  public: { port: 8081 },
  env: {
    LISTEN_PORT: "8081",
  },
});

export default template({
  id: "languagetool",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "6.8",
  name: "LanguageTool",
  description: "Open-source grammar, style and spell checker for 30+ languages: your own server for the LanguageTool browser extension and add-ins.",
  category: "productivity",
  icon: "languagetool",
  services: [app],
  groups: [group("LanguageTool", ["languagetool"])],
});
