# MCPHub

[MCPHub](https://github.com/samanhappy/mcphub) is a gateway for Model Context Protocol (MCP) servers. You add servers once in its dashboard, and AI clients such as Claude Code, Claude Desktop, Cursor and VS Code reach all of them through one endpoint, with keys you can limit to groups of servers.

## What gets deployed

- **mcphub** (`samanhappy/mcphub`), public on port `3000`: the dashboard, the MCP endpoints and the STDIO servers it runs. Its `mcphub-data` volume (2 GB) holds uploaded MCPB bundles, Skills and staged files.
- **postgres**, PostgreSQL with pgvector, private. It holds servers, groups, users, keys, settings and Smart Routing's tool embeddings.

The template generates MCPHub's session signing secret (`JWT_SECRET`) and the key that encrypts credentials users bind to servers (`CREDENTIAL_KEY_BODY`, which the start command turns into MCPHub's `MCPHUB_CREDENTIAL_ENCRYPTION_KEY`). Keep both as they are.

## Install inputs

- **Admin password**: at least 12 characters. MCPHub creates the user `admin` with it on its first start. After that, change passwords in MCPHub; the variable is only read while there are no users.

MCPHub keeps its own accounts and keys, so there's no Ployz login in front of it.

## First run

1. Open the address shown on the mcphub service and sign in as `admin` with your admin password.
2. Under **Servers** → **Add**, add one. The `mcp-server-fetch` package is already in the image, so a STDIO server with the command `uvx` and the argument `mcp-server-fetch` comes online at once.
3. Under **Settings** → **Access & Auth** → **Keys**, add a key and copy it; it's shown only once.
4. Point your client at `https://<your address>/mcp` with the header `Authorization: Bearer <key>`. Use `/mcp/<group>` or `/mcp/<server>` for a narrower set of tools.

For Cursor, in `mcp.json`:

```json
{
  "mcpServers": {
    "mcphub": {
      "url": "https://<your address>/mcp",
      "headers": { "Authorization": "Bearer <your key>" }
    }
  }
}
```

## Good to know

- STDIO servers run inside the mcphub container as root and download their packages on first start, so adding one is like running a command on that container. Give admin rights accordingly.
- MCPHub sends no email. An admin resets other users' passwords under **Users**.
- This is MCPHub's standard image, with Node.js and Python. Its `-full` image, with Playwright browsers and Docker, isn't used: Ployz doesn't give containers a Docker socket.

## License

MCPHub is open source under the Apache License 2.0.

## Links

- [MCPHub documentation](https://docs.mcphub.app)
- [Environment variables](https://docs.mcphub.app/configuration/environment-variables)
- [Source on GitHub](https://github.com/samanhappy/mcphub)
