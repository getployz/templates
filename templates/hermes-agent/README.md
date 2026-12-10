# Hermes Agent

Hermes Agent is Nous Research's open-source personal AI agent. You give it tasks in a chat and it works through them with tools (a terminal, files, web search and browsing, scheduled routines and the apps you connect), and it saves what it learns as skills and memory. This template self-hosts it on your own server with its web app on your address, so it keeps working while your laptop is off.

## What gets deployed

- **hermes-agent** (`nousresearch/hermes-agent:v1.0.0`, the official image) running `gateway run`, the same command as upstream's Docker and Docker Compose setup. It serves the Hermes web app on port `9120`, with `/api/status` as its health check.
- **hermes-agent-data** volume (10 GB) mounted at `/opt/data`, Hermes's home: `config.yaml`, provider keys you add in the app, chats, `memories/`, `skills/`, routines and logs.
- A small config mounted at `/etc/hermes/config.yaml`, Hermes's managed settings, that turns the web app on at `0.0.0.0:9120` with your public address. Everything else in `config.yaml` stays yours to change in the app.

Hermes keeps its state in SQLite on the volume and upstream says never to run two gateways on one data directory, so it runs as a single replica.

## Install

In the Ployz dashboard, choose **Create**, pick Hermes Agent from the templates, set a **Web app password**, optionally paste an OpenRouter, OpenAI or Anthropic API key, then **Stage template** and **Deploy**.

## First run

1. Open your Hermes Agent address from the service in the Ployz dashboard. It opens Hermes's **Sign in** page.
2. Sign in with the username `admin` and your **Web app password**.
3. Under **Let's set up your agent**, connect a model: **Nous Portal**, **Other providers**, or **I have an API key** for OpenRouter, OpenAI, Anthropic, Gemini and many others. If you pasted a key at install, Hermes already uses it.
4. Type a task in **Message Hermes** and watch it work.

## Sign-in

Hermes refuses to serve its web app beyond the server without a sign-in, so the template sets up its username and password provider: `admin` and the password you chose, with sessions signed by a key generated at install. Hermes has no header sign-in, so the Ployz login isn't put in front of it.

Hermes has one owner. Everyone who signs in acts as you, with the same chats, memory, tools and terminal, so give each person their own install. To change the password, set a new `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD` under the service's Variables and deploy.

## Models on your own servers

Hermes needs a model with at least 64K tokens of context. To use the Ollama template:

1. Deploy Ollama in the same project, add a variable `OLLAMA_CONTEXT_LENGTH` with the value `65536` to the ollama service, and download a model with a long enough context, such as `llama3.2:3b`.
2. On the hermes-agent service, add `OPENAI_BASE_URL` with the value `${{ ollama.OLLAMA_BASE_URL }}/v1` and set `OPENAI_API_KEY` to any text, such as `ollama`, then deploy.
3. In Hermes, open the model menu under the message box and pick your model under **OpenAI API**.

For the LiteLLM template, set `OPENAI_BASE_URL` to `http://${{ litellm.PLOYZ_PRIVATE_DOMAIN }}:4000/v1` and `OPENAI_API_KEY` to a LiteLLM virtual key. On CPU, small models answer slowly; a hosted provider is much faster.
