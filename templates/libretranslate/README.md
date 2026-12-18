# LibreTranslate

LibreTranslate is an open-source machine translation server, a self-hosted alternative to the Google Translate and DeepL APIs. It translates text and documents between about 50 languages with the Argos Translate models, on your server's CPU, through a web page and a JSON API. This template runs the official image behind your Ployz login.

## What gets deployed

- **libretranslate** (`libretranslate/libretranslate`) on port `5000`, public behind the Ployz login, with LibreTranslate's own `/health` health check. It runs two workers (`LT_THREADS`).
- **libretranslate-models**, a 5 GB volume at `/home/libretranslate/.local` holding the translation models.

## Install

Pick the languages to download, as codes separated by commas, such as `en,es,fr,de` (the default). Keep `en`: every model translates to or from English, and LibreTranslate goes through English between two other languages. Each language adds about 300 MB.

On the first start LibreTranslate downloads those models into the volume before it answers, which takes a few minutes; the health check waits up to 30 minutes for it. Later deploys start in seconds. To add a language, add its code to `LT_LOAD_ONLY` on the service and deploy: only the new models download. Grow the volume under its **Settings** → **Space** before adding many.

## First translation

1. Open the address shown on the libretranslate service in the dashboard and choose **Continue with Ployz**. LibreTranslate has no accounts of its own.
2. Pick the languages, or leave the source on **Auto Detect**, and type some text. **Translate Files** translates a document and keeps its layout.

## Use it from your apps

Apps in the same project call `http://<private address>:5000` with no API key; in a variable that's `http://${{ libretranslate.PLOYZ_PRIVATE_DOMAIN }}:5000`. The API reference is at `/docs`. Mastodon reads it from `LIBRE_TRANSLATE_ENDPOINT`.

To let apps outside the project use it, turn off **Require Ployz login** on the domain and limit strangers with `LT_REQ_LIMIT` (requests a minute per address), `LT_CHAR_LIMIT` and `LT_TRUST_FORWARDED_FOR=true`, then deploy. Every other [LibreTranslate setting](https://docs.libretranslate.com/guides/installation/#arguments) is an `LT_` variable on the service.

LibreTranslate doesn't log what you translate, and deletes translated documents within an hour.

## Links

- [LibreTranslate documentation](https://docs.libretranslate.com)
- [LibreTranslate on GitHub](https://github.com/LibreTranslate/LibreTranslate)
- [Argos Translate models](https://github.com/argosopentech/argospm-index)
