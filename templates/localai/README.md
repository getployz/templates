# LocalAI

[LocalAI](https://localai.io) runs open models on your own server behind an OpenAI-compatible API: chat and text generation, embeddings, image generation, speech to text and text to speech. It comes with a web app for installing models from its gallery, chatting, agents, and per-person accounts and API keys.

## CPU only

Ployz Servers have no GPU today, so LocalAI runs every model on the CPU. Small quantized models work well: a 0.6B to 3B chat model answers at a readable speed on 4 vCPUs, and embeddings, Whisper and Piper are quick. Models over about 8B parameters and image generation are slow. The gallery shows whether each model fits your server's memory.

## What it deploys

- **localai** (`localai/localai`, the CPU image) on port `8080`, public, checked at `/readyz`. It exports `LOCALAI_API_URL`, its OpenAI base URL on the private network.
- **localai-data**, a 20 GB volume at `/data`, holding models (`/data/models`), the backends LocalAI downloads to run them (`/data/backends`), runtime settings (`/data/configuration`), and the SQLite database with accounts, API keys and chats, plus uploads and generated files.

## Accounts

The template turns LocalAI's accounts on (`LOCALAI_AUTH=true`). The first person to open the address creates the admin account, so do that right after the deploy. Later sign-ups wait for the admin's approval (`LOCALAI_REGISTRATION_MODE=approval`). Every API request needs a key, made under your account's **API keys**, including requests from your own services over the private network. There's no Ployz login in front of LocalAI, because apps call its API with their keys.

Password reset and invite emails need SMTP. Without it, LocalAI answers that reset isn't available and writes nothing to its logs. Add the `LOCALAI_SMTP_*` variables (host, port, user, password, from) on the service to turn it on.

## First run

1. Open the address on the **localai** service and **Create the admin account**.
2. Go to **Models**, search for `gemma-3-1b-it`, a small chat model that answers quickly on CPU, and choose **Install**.
3. Start a **New chat**, pick the model, and send a message. On a small server, switch **Tools** off under the message box first: with tools on, LocalAI's chat sends about 11,000 tokens of instructions and asks for a larger context window, which takes minutes on CPU and more memory than a 4 GB server has.
4. To use LocalAI from an app, create a key under **API keys** and point the app at `https://<your LocalAI address>/v1`, or at `${{ localai.LOCALAI_API_URL }}` from a service in the same project.

## Links

- [LocalAI documentation](https://localai.io/docs/)
- [LocalAI on GitHub](https://github.com/mudler/LocalAI)
