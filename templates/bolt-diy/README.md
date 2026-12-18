# bolt.diy

[bolt.diy](https://github.com/stackblitz-labs/bolt.diy) is the open-source version of bolt.new: describe a web app in a chat, and an AI writes it, installs its packages and runs a live preview in your browser. This template runs it behind your Ployz login, with optional shared API keys for the model providers people use most.

## What it deploys

- **bolt-diy** (`ghcr.io/stackblitz-labs/bolt.diy`, release 1.0.3) on port `5173`, behind the Ployz login. It keeps nothing on disk: chats and projects live in each person's browser, and the apps it builds run there in a WebContainer.

## Inputs

All are optional. A key entered here is shared by everyone who signs in; leave them empty and each person pastes their own key in bolt.diy, where it stays in their browser. People never see the Anthropic, OpenAI or OpenRouter key. The OpenAI-compatible key is different: bolt.diy lets each person change the OpenAILike address in their browser and still sends the shared key to it, so anyone signed in can read it. Only enter one you'd hand to your team.

- **Anthropic API key**, **OpenAI API key** and **OpenRouter API key**: keys for those providers.
- **OpenAI-compatible API URL** and **OpenAI-compatible API key**: any OpenAI-compatible API, such as 9Router, LiteLLM, LocalAI or Ollama, with its address ending in `/v1`. Its models show under **OpenAILike**. Both are needed.

Other providers' keys can go on the bolt-diy service's Variables later, under the names bolt.diy reads (`GOOGLE_GENERATIVE_AI_API_KEY`, `DEEPSEEK_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`, `XAI_API_KEY` and others); mark them **Sealed** and deploy.

## Who can open it

bolt.diy has no accounts or password, so the template puts the Ployz login in front of it: only members of your Ployz organization get in, after **Continue with Ployz**. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

bolt.diy's server runs on Cloudflare's local Workers runtime, which only sees the service's variables because the template sets `CLOUDFLARE_INCLUDE_PROCESS_ENV=true`. Keep it, or the shared keys stop working.

The released image has no system certificate store, so that runtime can't reach any HTTPS provider (OpenRouter's model list fails with "TLS peer's certificate is not trusted"). The start command writes Node's built-in root certificates to `/tmp/root-cas.pem` and hands them to the runtime with `NODE_EXTRA_CA_CERTS` before it starts bolt.diy.

In release 1.0.3 the first build message of a chat in **Agent** mode fails with "The AI provider request failed" before it reaches the provider: a model wrapper drops the provider name of OpenAI, Anthropic and OpenAI-compatible models. The start command patches the two wrapper lines in the built server so they keep it.

bolt.diy answers only the hostnames it's told about, and the template gives it the service's public address in `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`. A custom domain becomes that address, so the generated one stops answering with "Blocked request"; to keep both, list them in that variable, separated by commas.

## First run

1. Open the address on the **bolt-diy** service and choose **Continue with Ployz**.
2. Pick a provider and a model above the prompt box, or paste your own API key for a provider without a shared one.
3. Describe an app and send it. bolt.diy starts from a starter project, and the code, a terminal and a live preview open on the right. Under **Ask For All** it asks you to **Accept** each file change and command.
4. Keep it with **Export → Download Code**, or **Deploy** it to GitHub, Netlify or Vercel.

bolt.diy runs the apps it builds in StackBlitz's WebContainers, which are free for personal and open-source use; StackBlitz asks for a [commercial license](https://webcontainers.io/enterprise) for production use in a company.

## Links

- [Documentation](https://stackblitz-labs.github.io/bolt.diy/)
- [GitHub](https://github.com/stackblitz-labs/bolt.diy)
