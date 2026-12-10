# LiteLLM

[LiteLLM](https://www.litellm.ai) is an open-source LLM gateway. Your apps call one OpenAI-compatible API, and LiteLLM routes each request to OpenAI, Anthropic, Gemini, Bedrock, Ollama or any of 100+ other providers. You hand out virtual keys with their own budgets and rate limits, and the admin UI tracks spend per key, team and model.

## What it deploys

- **litellm** (`ghcr.io/berriai/litellm`) on port `4000`: the proxy and its admin UI, with the `/health/readiness` health check. The address opens the admin UI; the API reference is at `/docs`. It keeps nothing on disk, so you can run more than one replica.
- **postgres**: models, virtual keys, teams, users and spend logs. Provider keys you add in the UI are stored encrypted with a salt key the template generates.
- **redis**: rate-limit and budget counters, shared by every LiteLLM replica.

The master key is generated at install and kept Sealed. You don't need it to sign in, add models or create virtual keys.

## Inputs

- **Admin password**: the password for the admin UI's `admin` user.

## First run

Open your LiteLLM address from the service in the Ployz dashboard and sign in as `admin` with the admin password you chose. Go to **Model Management** > **Add Model**, pick your provider, paste its API key, and choose **Test Connect** then **Add Model**. Try it in **Playground**, then create a key for your app under **Virtual Keys** and point any OpenAI SDK at your LiteLLM address with that key.

LiteLLM keeps its own login instead of the Ployz login, because apps call its API with virtual keys. The admin UI shows a reminder to give each admin their own account: invite yourself under **Internal Users** with the **Admin** role and sign in with your email from then on.

To change the admin password, set a new `UI_PASSWORD` on the litellm service's Variables and deploy.

## Links

- [LiteLLM proxy docs](https://docs.litellm.ai/docs/simple_proxy)
- [Admin UI](https://docs.litellm.ai/docs/proxy/ui)
- [GitHub](https://github.com/BerriAI/litellm)

## Install via CLI

```bash
ployz template install litellm
ployz deploy
```
