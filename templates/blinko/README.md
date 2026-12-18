# Blinko

Blinko is an open-source note-taking app for quick thoughts, with AI on top: write notes as Markdown cards, tag and attach files, then ask questions about your notes in plain language through the model provider you connect. This template runs it on PostgreSQL.

## What gets deployed

- **blinko** (`blinkospace/blinko`), public on port `1111`, with Blinko's `/health` check. It applies its database migrations on every start. A 10 GB `blinko-data` volume at `/app/.blinko` holds uploaded files, the embeddings index for AI search, and plugins.
- **blinko-postgres**: PostgreSQL from the shared `postgres()` block, with the `blinko` database. It holds notes, tags, users and settings, including AI provider keys.

`JWT_SECRET`, which signs sessions and API tokens, is generated at install and sealed. `NEXTAUTH_URL` and `NEXT_PUBLIC_BASE_URL` follow the blinko service's address, for share and RSS links.

## First run

1. Open the blinko service's address once the deploy finishes and choose **Sign Up**. The first account becomes the admin, and sign-up closes after it.
2. Sign in and write your first note in the box at the top.
3. For AI, add a provider and a chat and embedding model under **Settings** → **AI**, pick them as the defaults, and ask about your notes under **AI**.

## Accounts

After the first account, the admin adds people under **Settings** → **User List** → **Create User**, or turns on **Allow Registration** under **Settings** → **Basic Information**. Blinko sends no email, so the admin resets other people's forgotten passwords from the user list. Nobody can reset the admin's own password, so keep it in a password manager.

## AI

Blinko works with OpenAI, Anthropic, Azure OpenAI, Google, Ollama, OpenRouter, DeepSeek and any OpenAI-compatible API (**Customized supplier**). Nothing is set up at install, so no note leaves your Server until you add a provider. Search and chat over your notes need an embedding model; after adding one, choose **Force Rebuild** to index existing notes.

## Storage

Files stay on the `blinko-data` volume unless you choose S3 under **Settings** → **Storage**. Back up that volume together with PostgreSQL.

## Links

- [Blinko](https://blinko.space)
- [Blinko documentation](https://docs.blinko.space/en/introduction)
- [Source on GitHub](https://github.com/blinkospace/blinko)
