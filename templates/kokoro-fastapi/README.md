# Kokoro-FastAPI

Kokoro-FastAPI is a text-to-speech server for Kokoro, a small open voice model that sounds close to the big paid voices. It speaks nine languages in about 70 voices, which you can blend, through a web player and an OpenAI-compatible `/v1/audio/speech` API. This template runs the official CPU image behind your Ployz login.

## What gets deployed

- **kokoro-fastapi** (`ghcr.io/remsky/kokoro-fastapi-cpu`) on port `8880`, public behind the Ployz login, with its `/health` health check. The model and voices are baked into the image (about 5 GB), so nothing downloads at start, and the service has no volume.

## Install

There's nothing to fill in. Kokoro-FastAPI has no accounts, and its web player can't send an API key, so the public address asks for your Ployz login on every path. Apps in the same project call the private address with no login. Any service on your Servers can reach that address, so run only services you trust there.

## First speech

1. Open the address shown on the kokoro-fastapi service in the dashboard with `/web` on the end, and choose **Continue with Ployz**.
2. The FastKoko web player opens with the voice `af_heart` picked. Type some text and click **Generate Speech**. The download button in the player bar saves the audio, in MP3, WAV or PCM.

## Use it from your apps

Point an OpenAI text-to-speech client at `http://<private address>:8880/v1` with any API key, the model `kokoro` and a Kokoro voice such as `af_heart`. In a variable that's `http://${{ kokoro-fastapi.PLOYZ_PRIVATE_DOMAIN }}:8880/v1`. In Open WebUI, set **Admin Panel → Settings → Audio → Text-to-Speech Engine** to **OpenAI** with that URL. `GET /v1/audio/voices` lists the voices, and the API docs are at `/docs`.

To let apps outside the project call it, set `API_KEYS` on the service to a JSON list of keys you make up, such as `["a-long-random-key"]`, turn off **Require Ployz login** on the domain, and deploy. The web player stops working once `API_KEYS` is set, because it sends no key.

## Settings

The template sets `FORWARDED_ALLOW_IPS=*`, so Kokoro-FastAPI's own redirects (such as `/web` to `/web/`) stay on https behind Ployz's proxy, and `API_LOG_LEVEL=WARNING`: at INFO and Kokoro-FastAPI's default DEBUG, the logs show the start of every text you send. Every other setting in Kokoro-FastAPI's [configuration](https://github.com/remsky/Kokoro-FastAPI/blob/master/docs/configuration.md) is a variable on the service, such as `DEFAULT_VOICE`.

## Links

- [Kokoro-FastAPI on GitHub](https://github.com/remsky/Kokoro-FastAPI)
- [The Kokoro-82M model](https://huggingface.co/hexgrad/Kokoro-82M)
