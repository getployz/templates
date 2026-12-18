import { group, input, inputRef, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("whisper-asr-webservice", {
  image: "onerahmet/openai-whisper-asr-webservice:v2.0.1",
  template: { id: "whisper-asr-webservice", version },
  healthcheck: { path: "/health", port: 9000, timeoutSeconds: 300 },
  public: { port: 9000 },
  env: {
    ASR_ENGINE: "faster_whisper",
    ASR_MODEL: inputRef("MODEL"),
    API_KEY: inputRef("API_KEY"),
  },
});

export default template({
  id: "whisper-asr-webservice",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.0",
  name: "Whisper ASR Webservice",
  description: "A speech-to-text API for OpenAI's Whisper models: transcribe and translate audio and video through an OpenAI-compatible API, on your server's CPU, behind an API key.",
  category: "ai",
  icon: "whisper-asr-webservice",
  inputs: [
    input.select("MODEL", {
      label: "Whisper model",
      hint: "Bigger models are more accurate but slower and need more memory. The default, base, suits 2 vCPUs. The .en models are English only, and more accurate at their size.",
      required: true,
      default: "base",
      options: ["tiny", "tiny.en", "base", "base.en", "small", "small.en", "medium", "turbo"],
    }),
    input.secret("API_KEY", {
      label: "API key",
      hint: "At least 16 characters. Your apps send it with each request, so save it in your password manager.",
      minLength: 16,
    }),
  ],
  services: [app],
  groups: [group("Whisper ASR Webservice", ["whisper-asr-webservice"])],
});

export const meta: TemplateMeta = {
  tags: ["whisper", "speech to text", "transcription", "asr", "openai whisper", "faster-whisper", "subtitles", "ai"],
  website: "https://ahmetoner.github.io/whisper-asr-webservice",
  repository: "https://github.com/ahmetoner/whisper-asr-webservice",
  docs: "https://ahmetoner.github.io/whisper-asr-webservice",
  author: "getployz",
  primaryKeyword: "whisper asr webservice",
  secondaryKeywords: [
    "self hosted whisper api",
    "whisper docker",
    "self hosted speech to text",
    "openai compatible whisper server",
    "open webui speech to text",
    "self hosted transcription api",
  ],
  title: "Self-host Whisper ASR Webservice: a speech-to-text API",
  summary: "Run OpenAI's Whisper on a server you rent: transcribe or translate audio and video, with subtitles, through an OpenAI-compatible API behind your own key.",
  about:
    "Whisper ASR Webservice puts OpenAI's open Whisper speech-recognition models behind an HTTP API. Send it an audio or video file in any format FFmpeg reads and it returns the text, with timestamps per segment or word, as JSON, plain text, SRT or VTT subtitles. It recognizes about 100 languages, detects which one is spoken, and can translate speech into English. Its `/v1/audio/transcriptions` route speaks OpenAI's API, so Open WebUI, n8n and any OpenAI library can use it by changing the base URL, and its `/docs` page lets you try every route from the browser.\n\nThis template runs the official CPU image with the faster-whisper engine and int8 weights, which is several times faster than the original Whisper on a CPU. You pick the model at install, and it downloads on each start (seconds for base). Every route but the health check needs the API key you choose at install, so the service works for apps in other projects too, and it keeps no data, so it has no volume.",
  replaces: [
    {
      name: "Otter.ai Pro",
      url: "https://otter.ai/pricing",
      price: "$16.99 a month for 1,200 minutes",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The base model uses under 500 MB of memory; turbo wants about 2 GB and a 4-vCPU Server to keep up.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the whisper-asr-webservice service in the dashboard. It opens the API's docs page, which is its only UI; there's no sign-in form.",
    "Click **Authorize**, paste the API key you chose at install under **APIKeyHeader**, click **Authorize** under it, then **Close**.",
    "Open **POST /asr**, click **Try it out**, choose an audio or video file next to **audio_file**, and click **Execute**. When it's done, **Download file** under **Response body** saves the transcript; set **output** to `srt` or `vtt` before you execute for subtitles, or **task** to `translate` for an English translation.",
    "Give Open WebUI ears: in its **Admin Panel**, open **Settings**, then **Audio**, set the speech-to-text engine to **OpenAI**, the API base URL to `https://<your address>/v1` and the API key to yours.",
  ],
  faqs: [
    {
      q: "Is self-hosted Whisper free?",
      a: "Yes. Whisper ASR Webservice is open source under the MIT license, and OpenAI's Whisper models are MIT too, so there's no per-minute fee or usage cap. You pay your hosting provider for the server.",
    },
    {
      q: "Who can use my Whisper ASR Webservice?",
      a: "Only someone with the API key: every API route answers 401 without it. Only `/health` and the docs page are open. There's no Ployz login in front of it, because the apps that call it can't sign in through a browser; the key works from anywhere, including apps in other projects. If you've lost the key, set a new value for `API_KEY` on the service in the dashboard and deploy, then update your apps.",
    },
    {
      q: "How do my apps use it?",
      a: "Point any OpenAI speech-to-text client at `https://<your address>/v1` with your API key; the `model` field is required by OpenAI's libraries but ignored, since the server always uses the model you picked. Apps in the same Ployz project can use the private address instead, `http://<private address>:9000/v1`; in a variable that's `http://${{ whisper-asr-webservice.PLOYZ_PRIVATE_DOMAIN }}:9000/v1`. The original `/asr` route, which some apps such as Bazarr use, takes the key in an `X-API-Key` header.",
    },
    {
      q: "Which model should I pick?",
      a: "`base` is the default and transcribes faster than real time on 2 vCPUs. `small` and `medium` are more accurate and need about 1 and 2 GB of memory, and run slower than real time on small Servers. `turbo` is close to the largest model's accuracy at a fraction of its cost. Give `medium` and `turbo` a Server with 4 vCPUs and 4 GB of memory. For English-only audio, the `.en` models are more accurate than the multilingual ones of the same size. To switch, change `ASR_MODEL` on the service and deploy; it also takes any CTranslate2 model from Hugging Face, such as `distil-large-v3.5`.",
    },
    {
      q: "How fast is it on a CPU?",
      a: "With the default base model, a minute of speech takes a few seconds on 2 vCPUs. Larger models are several times slower per step up. For long files, setting `ASR_BATCH_SIZE` to `8` on the service usually speeds things up more than a bigger Server, and `ASR_VAD_FILTER=true` skips silence. Ployz Servers don't offer a GPU today.",
    },
    {
      q: "Does it keep my audio?",
      a: "No. Each upload is held only while it's transcribed and dropped once the text goes back, and the service has no volume. The logs show each file's name and length, never its text. The model is downloaded from Hugging Face at each start and kept only until the next deploy.",
    },
    {
      q: "Can it tell speakers apart?",
      a: "Yes, with the WhisperX engine: set `ASR_ENGINE` to `whisperx` and `HF_TOKEN` to a Hugging Face token that has accepted the pyannote speaker-diarization model's terms, deploy, then ask for `diarize=true` on `/asr` or `response_format=diarized_json` on the OpenAI route. It needs noticeably more memory and time on a CPU.",
    },
  ],
  license: "MIT",
  pairsWith: ["kokoro-fastapi", "open-webui", "n8n", "librechat"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 247,
    services: {
      "whisper-asr-webservice": 247,
    },
    diskMb: 0,
  },
};
