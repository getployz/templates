import { group, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("kokoro-fastapi", {
  image: "ghcr.io/remsky/kokoro-fastapi-cpu:v0.10.0",
  template: { id: "kokoro-fastapi", version },
  healthcheck: { path: "/health", port: 8880, timeoutSeconds: 300 },
  public: {
    port: 8880,
    login: true,
    appAuthOff: "Kokoro-FastAPI has no accounts, and its web player can't send an API key, so the Ployz login is what keeps your speech server yours. Apps in the same project reach it on its private address without one.",
  },
  env: {
    API_LOG_LEVEL: "WARNING",
    FORWARDED_ALLOW_IPS: "*",
  },
});

export default template({
  id: "kokoro-fastapi",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.10",
  name: "Kokoro-FastAPI",
  description: "An OpenAI-compatible text-to-speech server for the Kokoro voice model, with a web player, running on your server's CPU behind your Ployz login.",
  category: "ai",
  icon: "kokoro-fastapi",
  services: [app],
  groups: [group("Kokoro-FastAPI", ["kokoro-fastapi"])],
});

export const meta: TemplateMeta = {
  tags: ["kokoro", "kokoro-fastapi", "tts", "text to speech", "openai tts", "speech synthesis", "voice", "ai"],
  website: "https://github.com/remsky/Kokoro-FastAPI",
  repository: "https://github.com/remsky/Kokoro-FastAPI",
  docs: "https://github.com/remsky/Kokoro-FastAPI#readme",
  author: "getployz",
  primaryKeyword: "kokoro tts self hosted",
  secondaryKeywords: [
    "kokoro fastapi",
    "kokoro tts docker",
    "self hosted text to speech",
    "openai compatible tts server",
    "open webui text to speech",
    "elevenlabs alternative self hosted",
  ],
  title: "Self-host Kokoro TTS: an OpenAI-compatible text-to-speech server",
  summary: "Run Kokoro-FastAPI on a server you rent: natural-sounding speech from text in dozens of voices, through a web player or the OpenAI speech API, on CPU.",
  about:
    "Kokoro is a small open text-to-speech model (82 million parameters) that sounds close to the big paid voices, and Kokoro-FastAPI wraps it in a server. It speaks American and British English, Spanish, French, Hindi, Italian, Japanese, Portuguese and Mandarin in about 70 voices, which you can blend into new ones, and writes MP3, WAV, Opus, FLAC, AAC or raw PCM. Its `/v1/audio/speech` route speaks OpenAI's API, so Open WebUI, SillyTavern, n8n and any OpenAI library can use it by changing the base URL; it also has ElevenLabs- and Cartesia-compatible websockets for voice agents.\n\nThis template runs the official CPU image, with the model baked in, so nothing downloads at start and the service keeps no data. On 2 vCPUs a sentence is ready in a second or two, about three times faster than it takes to say it. The web player and API sit behind your Ployz login, since Kokoro-FastAPI has no accounts; apps in the same project call it on its private address.",
  replaces: [
    {
      name: "ElevenLabs Starter",
      url: "https://elevenlabs.io/pricing",
      price: "$6 a month for about 30 minutes of speech",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The image is about 5 GB, and Kokoro uses around 1 GB of memory while it speaks. More vCPUs make long texts faster.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the kokoro-fastapi service in the dashboard with `/web` on the end, and choose **Continue with Ployz**. Kokoro-FastAPI has no sign-in of its own.",
    "The FastKoko web player opens with the voice `af_heart` (American English) picked. Type or paste some text in the big box and click **Generate Speech**. The audio plays as it streams in, and the download button in the player bar saves it.",
    "Try other voices from **Search voices**, such as `bm_george` (British English) or `ff_siwis` (French). Pick more than one and set each one's weight to blend them, and change the speed and the format (MP3, WAV or PCM) under the list.",
    "Give Open WebUI a voice: in its **Admin Panel**, open **Settings**, then **Audio**, set the text-to-speech engine to **OpenAI**, the API base URL to `http://<private address>:8880/v1` when Open WebUI runs in the same project (the private address is on the kokoro-fastapi service's **Settings**), any API key, the model `kokoro` and a voice such as `af_heart`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kokoro TTS free?",
      a: "Yes. Kokoro-FastAPI and the Kokoro model are both open source under the Apache-2.0 license, so you can use the speech commercially, with no per-character fee or usage cap. You pay your hosting provider for the server.",
    },
    {
      q: "Who can use my Kokoro-FastAPI?",
      a: "Only members of your Ployz organization, through the public address: Kokoro-FastAPI has no accounts, and its web player can't send an API key, so every path asks for your Ployz login first. Apps in the same Ployz project and environment call it on its private address with no login; any service on your Servers can reach that address, so run only services you trust there. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "How do my apps use it?",
      a: "Point any OpenAI text-to-speech client at `http://<private address>:8880/v1`, with any API key, the model `kokoro`, and a Kokoro voice name such as `af_heart` instead of `alloy`. The private address is on the kokoro-fastapi service's **Settings** in the dashboard; in a variable, write `http://${{ kokoro-fastapi.PLOYZ_PRIVATE_DOMAIN }}:8880/v1`. `GET /v1/audio/voices` lists every voice, and the API docs are at `/docs` on the same address.",
    },
    {
      q: "Can apps outside my project call it?",
      a: "Not while the Ployz login guards the address, since an API client can't sign in through a browser. To open the API to them, add the variable `API_KEYS` with a JSON list of keys you make up, such as `[\"a-long-random-key\"]`, turn off **Require Ployz login** on the domain, and deploy. Clients then send the key as their usual API key. The web player can't send a key, so it stops working once `API_KEYS` is set.",
    },
    {
      q: "Which languages and voices are there?",
      a: "About 70 voices across American and British English, Spanish, French, Hindi, Italian, Japanese, Brazilian Portuguese and Mandarin. A voice's first letter is its language (`a` American, `b` British, `e` Spanish, `f` French, `h` Hindi, `i` Italian, `j` Japanese, `p` Portuguese, `z` Mandarin) and its second is `f` or `m`. Write `af_bella+af_sky` or `af_bella(2)+af_sky(1)` to blend voices into a new one.",
    },
    {
      q: "How fast is it on a CPU?",
      a: "Fast enough to listen live. On 2 vCPUs Kokoro makes speech about three times faster than it takes to say it, and the first audio of a streamed request arrives in under a second or two, so a long article reads out without waiting for the whole file. More vCPUs help long texts; a GPU isn't needed, and Ployz Servers don't offer one today.",
    },
    {
      q: "Does it keep what I send?",
      a: "Not for long. The service has no volume. Text is turned into audio in memory, but the web player also saves each result as a download file in the container, and keeps the three newest until the next generation or the next deploy. The template sets the log level to WARNING, because at Kokoro-FastAPI's default DEBUG level, and at INFO, the logs show the start of every text you send. To see more while you debug, set `API_LOG_LEVEL` to `INFO` on the service and deploy.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: ["whisper-asr-webservice", "open-webui", "sillytavern", "n8n", "librechat"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1046,
    services: {
      "kokoro-fastapi": 1046,
    },
    diskMb: 0,
  },
};
