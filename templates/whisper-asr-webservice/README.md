# Whisper ASR Webservice

Whisper ASR Webservice puts OpenAI's open Whisper speech-recognition models behind an HTTP API. It transcribes audio and video in about 100 languages, translates speech into English, and returns text, JSON with timestamps, or SRT and VTT subtitles, through an OpenAI-compatible `/v1/audio/transcriptions` API and its original `/asr` route. This template runs the official CPU image with the faster-whisper engine behind an API key.

## What gets deployed

- **whisper-asr-webservice** (`onerahmet/openai-whisper-asr-webservice`) on port `9000`, public, with its `/health` health check, which passes once the model is loaded. The model downloads from Hugging Face on each start (seconds for `base`), and the service keeps nothing, so it has no volume.

## Install

The install asks for:

- **Whisper model**: `base` by default. `tiny`, `small`, `medium` and `turbo` trade speed for accuracy, and the `.en` models are English only. It becomes `ASR_MODEL` on the service.
- **API key**: at least 16 characters. Every API route answers 401 without it; only `/health` and the docs page are open. Ployz seals it, so save it somewhere; to change it, set a new `API_KEY` on the service and deploy.

There's no Ployz login in front of it, because the apps that call it can't sign in through a browser.

## First transcript

1. Open the address shown on the service in the dashboard. It opens the API's docs page.
2. Click **Authorize**, paste your API key under **APIKeyHeader**, and click **Authorize** under it.
3. Open **POST /asr**, click **Try it out**, choose a file next to **audio_file**, and click **Execute**. **Download file** saves the transcript; set **output** to `srt` or `vtt` for subtitles.

The docs page fills the OpenAI route's optional fields with the placeholder `string`, which the server refuses, so try that route from code or curl instead.

From a terminal on any computer:

```bash
curl https://<your address>/v1/audio/transcriptions -H "Authorization: Bearer <api key>" -F model=whisper-1 -F file=@meeting.mp3
```

## Use it from your apps

Point any OpenAI speech-to-text client at `https://<your address>/v1` with your API key. Apps in the same project can use `http://${{ whisper-asr-webservice.PLOYZ_PRIVATE_DOMAIN }}:9000/v1` instead. In Open WebUI, set **Admin Panel → Settings → Audio → Speech-to-Text Engine** to **OpenAI** with that URL and key.

## Settings

Every setting in the [configuration docs](https://ahmetoner.github.io/whisper-asr-webservice/environmental-variables/) is a variable on the service. `ASR_BATCH_SIZE=8` speeds up long files, `ASR_VAD_FILTER=true` skips silence, and `MAX_UPLOAD_SIZE_MB` caps uploads. Speaker labels need `ASR_ENGINE=whisperx` and a Hugging Face token in `HF_TOKEN`.

## Links

- [Whisper ASR Webservice documentation](https://ahmetoner.github.io/whisper-asr-webservice)
- [Whisper ASR Webservice on GitHub](https://github.com/ahmetoner/whisper-asr-webservice)
