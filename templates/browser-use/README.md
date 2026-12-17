# Browser Use Web UI

[Browser Use Web UI](https://github.com/browser-use/web-ui) is a browser page for the open-source [Browser Use](https://browser-use.com) agent. Describe a task in plain words and an AI agent opens Chromium, reads the page, clicks and types until it's done, then reports back. It works with OpenAI, Anthropic, Google Gemini, DeepSeek, Mistral and other providers, or a model on Ollama.

## What gets deployed

- **browser-use**, public on port `7788`, behind the Ployz login. Ployz builds it from the `main` branch of [browser-use/web-ui](https://github.com/browser-use/web-ui) with Railpack: Python 3.11, the project's requirements, Playwright's Chromium and its system libraries, and Xvfb, a virtual display the browser draws on. The first deploy builds for about ten minutes.

The Web UI project publishes no public image, and its Dockerfile no longer builds as-is (Playwright's driver now needs `libatomic1`, which the Dockerfile doesn't install), so the template builds the repository with Railpack instead. The `RAILPACK_*` variables on the service set up that build.

## Install

In the Ployz dashboard, choose **Create**, pick Browser Use Web UI from the templates, and fill in:

- **LLM provider**: the provider the agent starts on.
- **OpenAI API key**, **Anthropic API key**, **Google Gemini API key** (optional): keys for those providers. Ployz seals them. You can also set `DEEPSEEK_API_KEY` or `MISTRAL_API_KEY` on the service later, or paste a key into the UI.
- **Ollama address** (optional): leave it empty and, after install, set `OLLAMA_ENDPOINT` to `${{ ollama.OLLAMA_BASE_URL }}` to use the Ollama template on your servers.

## Who can use it

The Web UI has no accounts or login of its own, so the template puts the Ployz login in front of it: only members of your Ployz organization can open it, and they all share the same keys and settings.

## First run

1. When the deploy finishes, open the address shown on the browser-use service and choose **Continue with Ployz**.
2. Under **Agent Settings**, check the **LLM Provider** and pick or type a **LLM Model Name**. Turn **Use Vision** off for a model that can't read images.
3. Open **Run Agent**, type a task such as `Go to https://example.com and tell me the main heading`, and click **Submit Task**. Each step appears under **Task Outputs** with a screenshot; the answer comes last.

## What isn't kept

Nothing is kept across deploys: browser profiles, agent histories, recordings and settings saved with **Save UI Settings** live in the container. Save a settings file to your computer and load it again under **Load & Save Config**. Keys set as variables stay.

## Upstream status

The Web UI runs browser-use 0.1, not the 1.0 library, and gets few changes upstream: its author now works on VibeSurf. Each deploy builds the latest `main`.

## Links

- [Browser Use Web UI on GitHub](https://github.com/browser-use/web-ui) (MIT)
- [Browser Use documentation](https://docs.browser-use.com)
