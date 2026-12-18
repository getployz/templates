# SillyTavern

[SillyTavern](https://sillytavern.app) is a chat and roleplay front end for large language models: characters, personas, lorebooks, group chats, prompt presets and extensions, connected to OpenAI, Anthropic, OpenRouter and 20+ other APIs, or to models on your own servers through any OpenAI-compatible API. This template runs it on your server, behind your Ployz login, so you can open the same characters and chats from any device.

## What it deploys

- **sillytavern** (`ghcr.io/sillytavern/sillytavern`) on port `8000`, public, behind the Ployz login, checked at `/version`.
- **sillytavern-data**, a 5 GB volume at `/home/node/app/data` for characters, chats, personas, lorebooks, settings, saved API keys and the extensions you install for yourself. Extensions installed for all users live outside the volume and are gone after a redeploy.

## Who can open it

SillyTavern is built to run on one computer, and out of the box it refuses visitors from any other address. The template turns that whitelist off (`SILLYTAVERN_WHITELISTMODE=false`) and, since SillyTavern refuses to start without some protection, sets `SILLYTAVERN_SECURITYOVERRIDE=true`. The Ployz login on the public address is what protects it: only members of your Ployz organization get in, after **Continue with Ployz**, and they all share one SillyTavern user. Any service on your servers can reach SillyTavern's private address without that login, so run only services you trust there. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

## First run

1. Open the address on the **sillytavern** service and choose **Continue with Ployz**.
2. Type a **Persona Name**, the name characters call you, and choose **Save**.
3. Click the plug icon (**API Connections**). Set **API** to **Chat Completion**, pick a **Chat Completion Source**, paste its API key and choose **Connect**.
4. Open the character list (the card icon at the top right), pick **Seraphina** and send a message.

## Models on your own server

Deploy the [LocalAI](../localai/README.md) template, install a model from its **Models** page and create an API key under your account. In SillyTavern, pick **Custom (OpenAI-compatible)** as the source, enter `http://<localai private address>:8080/v1` (the private address is on the localai service in the dashboard) with the key, and choose **Connect**. Ollama and LiteLLM work the same way. SillyTavern calls the model from the server, so private addresses work.

## Settings

SillyTavern's `config.yaml` isn't on the volume, so every deploy rebuilds it from its defaults, so the template sets its options as `SILLYTAVERN_*` variables, the upper-cased config key with dots as underscores (`SILLYTAVERN_EXTENSIONS_AUTOUPDATE=false`). Add more on the service and deploy. Everything you change in the app itself is saved on the volume.

## Links

- [SillyTavern documentation](https://docs.sillytavern.app)
- [SillyTavern on GitHub](https://github.com/SillyTavern/SillyTavern)
