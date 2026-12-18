# n8n-MCP

[n8n-MCP](https://github.com/czlonkowski/n8n-mcp) is a Model Context Protocol (MCP) server for n8n. AI assistants such as Claude Code, Claude Desktop, Cursor and Windsurf connect to it and get docs, properties and examples for more than 4,000 n8n nodes, a library of workflow templates and a workflow validator. Given your n8n's address and an API key, they can also create, edit, test and debug workflows in your n8n.

## What gets deployed

- **n8n-mcp** (`ghcr.io/czlonkowski/n8n-mcp:2`) in HTTP mode, public on port `3000`. It has no volume: the node and template library ships inside the image, so each deploy of a newer 2.x release brings newer nodes. The workflow versions n8n-MCP saves before it changes a workflow live in the container too, so a deploy clears them; your workflows stay in n8n.

Anonymous usage statistics are off (`N8N_MCP_TELEMETRY_DISABLED`).

## Install inputs

- **Access token** (required): at least 32 characters, using letters, numbers, `-` and `_`. MCP clients send it as `Authorization: Bearer <token>`; without it, `/mcp` answers 401. Save it in your password manager, because Ployz seals it and the dashboard can't show it again. To change it, set a new `AUTH_TOKEN` on the n8n-mcp service and deploy.
- **n8n address** and **n8n API key** (optional): your n8n's https address, such as `https://n8n.example.com`, and a key from n8n's **Settings** → **n8n API**. With both, n8n-MCP adds its workflow, execution, credential and data-table tools. Leave them empty to use only the docs and validation tools; you can add `N8N_API_URL` and `N8N_API_KEY` as variables on the service later and deploy.

n8n-MCP checks the token itself, so there's no Ployz login in front of it. It only connects to n8n at a public address, so use the https address shown on your n8n service.

## First run

1. Copy the address shown on the n8n-mcp service. Your MCP endpoint is that address followed by `/mcp`. Opening the address itself shows a short JSON description of the server.
2. Add the endpoint to your assistant as a remote HTTP MCP server with the header `Authorization: Bearer <your access token>`. For Cursor, in `mcp.json`:

   ```json
   {
     "mcpServers": {
       "n8n-mcp": {
         "url": "https://<your address>/mcp",
         "headers": { "Authorization": "Bearer <your access token>" }
       }
     }
   }
   ```

   For Claude Code:

   ```bash
   claude mcp add --transport http n8n-mcp https://<your address>/mcp --header "Authorization: Bearer <your access token>"
   ```

3. Ask your assistant which n8n node does a job, or to build a workflow. With n8n connected, it creates the workflow in your n8n, unpublished until you publish it.

## Limiting what it can do

`DISABLED_TOOLS` and `DISABLED_TOOL_OPERATIONS` on the n8n-mcp service turn tools or single operations off; the [read-only recipe](https://github.com/czlonkowski/n8n-mcp#read-only-deployment) lists every write. A read-only n8n API key limits it on n8n's side too.

## License

n8n-MCP is open source under the MIT license. n8n itself is under n8n's Sustainable Use License.

## Links

- [n8n-MCP on GitHub](https://github.com/czlonkowski/n8n-mcp)
- [HTTP deployment guide](https://github.com/czlonkowski/n8n-mcp/blob/main/docs/HTTP_DEPLOYMENT.md)
- [Tools reference](https://github.com/czlonkowski/n8n-mcp#available-mcp-tools)
