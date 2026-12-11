# OpenClaw

OpenClaw is an open-source personal AI agent, formerly Clawdbot and then Moltbot. You chat with it in its web Control UI or from Telegram, WhatsApp, Discord and other apps, and it does the work with tools: a shell, files, a browser, scheduled jobs and the services you connect. This template self-hosts it on your own server, so it keeps answering while your laptop is off, with its Control UI on your address behind the Ployz login.

## What gets deployed

- **openclaw** (`ghcr.io/openclaw/openclaw:2026.12.7`, the official image) running `gateway`, the same command as upstream's Docker Compose setup. It serves the gateway and Control UI on port `18789`, with `/healthz` as its health check.
- **openclaw-data** volume (10 GB) mounted at `/home/node/.openclaw`, OpenClaw's state directory: `openclaw.json`, saved provider keys, chats and sessions, the agent's workspace and memory files, and logs.
- A starting `openclaw.json`, copied onto the volume on the first start only, that sets the gateway's sign-in (below) and its public address. After that the file is OpenClaw's, and changes you make in **Settings** stay.

OpenClaw keeps its state in files and SQLite on the volume and runs one gateway per state directory, so it runs as a single replica.

## Install

In the Ployz dashboard, choose **Create**, pick OpenClaw from the templates, optionally paste an OpenAI, Anthropic or OpenRouter API key, then **Stage template** and **Deploy**.

## First run

1. Open your OpenClaw address from the service in the Ployz dashboard.
2. Choose **Continue with Ployz**. OpenClaw signs you in from your Ployz account and opens its **Models** settings.
3. Connect a provider with its API key, such as OpenAI, Anthropic or OpenRouter, or choose **Find local models** for Ollama (below). OpenClaw tests the model, then asks what to do first.
4. Choose **Talk to my agent** and send a message.

## Sign-in

OpenClaw's Control UI can run commands, read files and change config on the server, and upstream says never to expose it publicly. Out of the box, a browser that reaches it from another machine must paste a gateway token and then be approved with `openclaw devices approve` in a terminal on the server.

This template uses OpenClaw's trusted-proxy sign-in instead. The Ployz login sits in front of the whole address and passes your Ployz email in the `X-OpenClaw-User` header; OpenClaw signs you in as that user and approves your browser with full admin rights on the spot. There is no OpenClaw password or token to keep.

- Only people in your Ployz organization get past the Ployz login, and everyone who does is a full admin of the agent, with its chats, memory, tools and shell. A second install doesn't separate people: every member can sign in to every install. Only use it in an organization of people you'd hand a shell on the server.
- Ployz removes the header from visitors, but any other service on your servers can reach OpenClaw's private address and send it. OpenClaw trusts Ployz's private network (`10.210.0.0/16` and `fdcd::/16`) as its proxy, so it trusts everything you run on those servers. A cluster enrolled on a private network other than the default `10.210.0.0/16` needs its range added to `gateway.trustedProxies` in OpenClaw's config.
- OpenClaw accepts the Control UI from one address only, the service's first domain when it starts. Pick a custom domain under **Public domain** at install so it gets the Ployz login. A domain added later must also have the Ployz login with the user header `X-OpenClaw-User`, and after a deploy the old address stops connecting.
- OpenClaw logs a `SECURITY WARNING` about auto-approving admin devices at each start. With the Ployz login in front, that's expected.

## Models on your own servers

1. Deploy the Ollama template in the same environment with a model that supports tools, such as `qwen3:1.7b`.
2. In OpenClaw, open **Settings**, then **Models**, choose **Find local models**, then **Choose connection** under Ollama and **Local only**.
3. Enter `http://ollama:11434`. Use the service's name without `.internal`: OpenClaw treats a bare name as a local server that needs no key, and asks for an Ollama Cloud key for a dotted one.

For the LiteLLM template, connect the **LiteLLM** provider with `http://litellm:4000` and a LiteLLM virtual key. OpenClaw asks local models for a long context, so Ollama needs several GB of memory beside OpenClaw's own 1 GB; give the Server at least 8 GB. On CPU a small model takes a minute or more per answer and sometimes replies in raw JSON instead of using its tools; a hosted provider or a larger model works much better.

## Messaging apps

Telegram, WhatsApp, Discord, Slack and others are set up after install under **Settings**, then **Channels**. For Telegram, create a bot with **@BotFather**, choose **Set up Telegram**, paste its token and keep the DM policy at **Pairing**. Then message the bot: it answers with a pairing code, and the request shows up under **Channels** for you to approve. These connections are outbound, so they work behind the Ployz login.

## Links

- [OpenClaw](https://openclaw.ai)
- [Docker install docs](https://docs.openclaw.ai/install/docker)
- [Trusted proxy auth](https://docs.openclaw.ai/gateway/trusted-proxy-auth)
- [Source on GitHub](https://github.com/openclaw/openclaw)
