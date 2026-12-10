# AnythingLLM

AnythingLLM is an all-in-one AI workspace: upload documents or websites and chat with them using any model, with answers that cite their sources. This template runs it on your own server with its built-in model engine turned on, so it works without an API key.

## What gets deployed

- **anythingllm** (`mintplexlabs/anythingllm:1.20`) exposed on port `3001` with `/api/ping` healthcheck. The built-in engine (llama.cpp through Lemonade) is on, so **Built-in** is the default provider in onboarding.
- **anythingllm-data** persistent volume (20 GB) for documents, the LanceDB vector database, downloaded models, the SQLite database and the settings AnythingLLM saves from its UI.

AnythingLLM keeps everything in its storage folder and has no S3 or shared-cache option, so it runs as a single replica.

## Install

In the Ployz dashboard, choose **Create**, pick AnythingLLM from the templates, then **Stage template** and **Deploy**.

## First run

Open your AnythingLLM address from the service in the Ployz dashboard right after the deploy and choose **Get Started**.

1. **LLM preference:** keep **Built-in** and download a small model from the table, such as Qwen3.5-0.8B, or pick a provider such as OpenAI, Anthropic or Ollama and enter its key or address.
2. **Who uses it:** **My team** creates the admin account; **Just me** offers a password. Set one either way before you upload anything: the address is public, and until you do, anyone who opens it gets in. If you land in the app without signing in, set a password or turn on **My team** under **Settings → Security**.
3. In **My Workspace**, attach a document with the **+** in the chat box and ask about it. The answer lists the document under **Sources**.

AnythingLLM keeps its own accounts, so the template puts no Ployz login in front of it. Its developer API uses API keys you create in its settings, and a chat widget you publish answers anyone on the sites you allow.

Documents, vectors and models stay on the volume. With a hosted provider such as OpenAI, your questions and the relevant document excerpts are sent to that provider.

## Settings survive redeploys

AnythingLLM saves the provider, model and sign-in settings you pick in its UI to a `.env` file. The template's start command keeps that file on the volume, so a redeploy or a move keeps them.

## Using Ollama instead

The built-in engine covers most single-server setups. To use a separate Ollama, add the Ollama template to the same project, give the anythingllm service a variable `OLLAMA_BASE_PATH` with the value `${{ ollama.OLLAMA_BASE_URL }}`, and deploy. Then pick **Ollama** under **Settings → AI Providers → LLM**; the address is filled in and its models are listed.
