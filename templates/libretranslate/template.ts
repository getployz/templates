import { group, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "1.11.0";

/** Argos Translate's language codes, plus the ISO names LibreTranslate also accepts for Brazilian Portuguese and Chinese. */
const languages = [
  "ar", "az", "bg", "bn", "ca", "cs", "da", "de", "el", "eo", "es", "et", "eu", "fa", "fi", "fr", "ga", "gl", "he", "hi",
  "hu", "id", "it", "ja", "ko", "ky", "lt", "lv", "ms", "nb", "nl", "pb", "pl", "pt", "ro", "ru", "sk", "sl", "sq", "sv",
  "sw", "th", "tl", "tr", "uk", "ur", "vi", "zh", "zt", "pt-BR", "zh-Hans", "zh-Hant",
];
const code = `(?:${[...languages, "en"].join("|")})`;

/**
 * The entrypoint downloads the models for `LT_LOAD_ONLY` into the volume before it starts the server, and fetches any
 * language added to the list on the next start. Every model translates to or from English, so the list must hold `en`.
 * Gunicorn trusts the proxy's X-Forwarded-Proto only with FORWARDED_ALLOW_IPS, and without it a translated file's
 * download link points at http.
 */
const app = service("libretranslate", {
  image: `libretranslate/libretranslate:v${VERSION}`,
  template: { id: "libretranslate", version },
  healthcheck: { path: "/health", port: 5000, timeoutSeconds: 1800 },
  public: {
    port: 5000,
    login: true,
    appAuthOff: "LibreTranslate has no accounts, and its web page can't send an API key, so the Ployz login is what keeps your translator yours. Apps in the same project call it on its private address without one.",
  },
  env: {
    LT_LOAD_ONLY: inputRef("LANGUAGES"),
    LT_UPDATE_MODELS: "true",
    LT_THREADS: "2",
    FORWARDED_ALLOW_IPS: "*",
  },
});

export default template({
  id: "libretranslate",
  version,
  requires: ["login", "healthcheck_port", "long_healthcheck"],
  appVersion: VERSION,
  name: "LibreTranslate",
  description: "A self-hosted machine translation API and web translator for about 50 languages, running offline on your server's CPU behind your Ployz login.",
  category: "ai",
  icon: "libretranslate",
  inputs: [
    input.string("LANGUAGES", {
      label: "Languages",
      hint: "Language codes separated by commas, with no spaces, such as en,es,fr,de. Keep en in the list: every model translates to or from English. Each language adds about 300 MB to download.",
      required: true,
      default: "en,es,fr,de",
      pattern: `(?:${code},)*en(?:,${code})*`,
    }),
  ],
  services: [app],
  volumes: [volume("models", [{ service: "libretranslate", path: "/home/libretranslate/.local" }])],
  groups: [group("LibreTranslate", ["libretranslate"])],
});

export const meta: TemplateMeta = {
  tags: ["libretranslate", "translation", "machine translation", "translate api", "google translate alternative", "deepl alternative", "argos translate", "ai"],
  website: "https://libretranslate.com",
  repository: "https://github.com/LibreTranslate/LibreTranslate",
  docs: "https://docs.libretranslate.com",
  author: "getployz",
  primaryKeyword: "libretranslate self hosted",
  secondaryKeywords: [
    "libretranslate docker",
    "self hosted translation api",
    "google translate api alternative",
    "deepl api alternative self hosted",
    "offline machine translation server",
  ],
  title: "Self-host LibreTranslate, an open-source translation API",
  summary: "Run LibreTranslate on a server you rent: translate text and documents between about 50 languages through a web page or an API, with no per-character fees.",
  about:
    "LibreTranslate is an open-source machine translation server. It translates text, HTML and documents (Word, PowerPoint, OpenDocument, PDF, EPUB and more) between about 50 languages, detects the language of a text, and does it all with the Argos Translate models on your own CPU, so nothing you translate leaves your server. It has a simple translator web page and a JSON API that Mastodon, Discourse, n8n, Weblate and many other apps can use instead of Google Translate or DeepL.\n\nThis template runs the official image with the languages you pick at install. The models download into a volume on the first start, so later deploys start in seconds, and adding a language later downloads just that one. The web page and API sit behind your Ployz login, since LibreTranslate has no accounts; apps in the same project call it on its private address.",
  replaces: [
    {
      name: "Google Cloud Translation",
      url: "https://cloud.google.com/translate/pricing",
      price: "$20 per million characters after the first 500,000 a month",
    },
    {
      name: "DeepL API Pro",
      url: "https://www.deepl.com/pro-api",
      price: "$5.49 a month plus $25 per million characters",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The image is about 1 GB and four languages take another 1 GB of models. LibreTranslate uses about 500 MB once it has translated, and up to 1.5 GB while it translates.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the libretranslate service in the dashboard, and choose **Continue with Ployz**. LibreTranslate has no sign-in of its own. The first deploy takes a few minutes while it downloads the models for your languages.",
    "Pick the languages at the top of the translator, or leave the source on **Auto Detect**, then type or paste some text on the left. The translation shows on the right as you type.",
    "Choose **Translate Files** to translate a document, such as a `.docx`, `.odt`, `.pptx` or `.txt` file, and download the translated copy, with its layout kept.",
    "Connect an app in the same project: point its LibreTranslate setting at `http://<private address>:5000`, with the private address shown on the libretranslate service's **Settings**, and leave the API key empty. In Mastodon that's the `LIBRE_TRANSLATE_ENDPOINT` variable.",
  ],
  faqs: [
    {
      q: "Is self-hosted LibreTranslate free?",
      a: "Yes. LibreTranslate is open source under the [AGPL-3.0](https://github.com/LibreTranslate/LibreTranslate/blob/main/LICENSE), and the Argos Translate models are free too, so there's no per-character fee or monthly cap. You pay your hosting provider for the server. LibreTranslate's hosted API at libretranslate.com is a separate paid service you don't need.",
    },
    {
      q: "Which languages can I add, and how?",
      a: "About 50, including Arabic (`ar`), Chinese (`zh`, and `zt` for traditional), Dutch (`nl`), French (`fr`), German (`de`), Hindi (`hi`), Italian (`it`), Japanese (`ja`), Korean (`ko`), Polish (`pl`), Portuguese (`pt`, and `pb` for Brazilian), Russian (`ru`), Spanish (`es`), Turkish (`tr`) and Ukrainian (`uk`); [Argos Translate's model list](https://github.com/argosopentech/argospm-index) has them all. To add one, add its code to `LT_LOAD_ONLY` on the libretranslate service in the dashboard, such as `en,es,fr,de,it`, and deploy. LibreTranslate downloads just the new models when it starts. Removing a code doesn't delete models already downloaded. If a new language doesn't show up, open the service's **Logs**: a code LibreTranslate doesn't know is logged as `Unavailable language codes`, and the server starts without it.",
    },
    {
      q: "How much disk do the models need?",
      a: "About 300 MB a language, for its models to and from English, so the four default languages take about 1 GB and all 50 about 14 GB. They live on the `libretranslate-models` volume, which starts at 5 GB. Before adding many languages, grow it in the volume's **Settings**, under **Space**.",
    },
    {
      q: "Who can use my LibreTranslate?",
      a: "Only members of your Ployz organization, through the public address: LibreTranslate has no accounts, and its web page can't send an API key, so every path asks for your Ployz login first. Apps in the same Ployz project and environment call it on its private address with no login; any service on your Servers can reach that address, so run only services you trust there. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "Can apps outside my project use it?",
      a: "Not while the Ployz login guards the address, since an API client can't sign in through a browser. To open it, turn off **Require Ployz login** on the domain, and add these variables to the service so strangers can't use up your CPU: `LT_REQ_LIMIT` (requests a minute from one address, such as `30`), `LT_CHAR_LIMIT` (the longest text, such as `5000`) and `LT_TRUST_FORWARDED_FOR` set to `true`, so the limit counts each visitor rather than the Ployz proxy. Then deploy. Anyone with the address can translate, as on LibreTranslate's public mirrors.",
    },
    {
      q: "How good are the translations?",
      a: "Good enough to read, below DeepL and Google Translate. The Argos Translate models are small, so they run on a CPU, and they translate common languages to and from English best. Between two languages other than English, LibreTranslate goes through English, which loses some nuance.",
    },
    {
      q: "How fast is it on a CPU?",
      a: "A sentence takes well under a second on 2 vCPUs, and a page of text a few seconds. The first translation in a language is slower, while LibreTranslate loads its model. The template runs two workers (`LT_THREADS`), so two requests translate at once, using up to about 1.5 GB of memory; raise it on a bigger server.",
    },
    {
      q: "Does LibreTranslate keep what I translate?",
      a: "No. It translates in memory and doesn't log the text. A translated document waits in the container for you to download it, and LibreTranslate deletes it within an hour. Nothing is sent outside your server once the models are downloaded.",
    },
  ],
  license: "AGPL-3.0-only",
  pairsWith: ["mastodon", "discourse", "n8n", "languagetool"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 476,
    services: {
      libretranslate: 476,
    },
    diskMb: 855,
  },
};
