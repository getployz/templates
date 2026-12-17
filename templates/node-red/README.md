# Node-RED

Node-RED is a low-code tool for wiring together devices, APIs and online services. You build flows of nodes in a browser editor, and Node-RED runs them on HTTP requests, MQTT messages, timers and webhooks. This template self-hosts the official Node-RED image with its editor behind your Ployz login.

## What gets deployed

- **node-red** (`nodered/node-red:5`) on port `1880`, public, with a check on Node-RED's `/settings` admin API. `/data` is on the `node-red-data` volume: flows, encrypted credentials, editor settings and nodes installed from **Manage palette**.
- **node-red-settings**, a config mounted at `/config/settings.js`. It loads Node-RED's default settings and changes three things: the port (`1880`), `httpNodeRoot` (`/api`) and `credentialSecret`, read from the generated `NODE_RED_CREDENTIAL_SECRET`. Keep that variable, or Node-RED can't read the credentials it saved.

## Login

Node-RED's editor has no login unless you set `adminAuth`, and anyone who reaches it can run code on the server. The template puts the whole address behind the Ployz login instead, so only members of your Ployz organization reach the editor, with no second password to manage. Node-RED has no accounts of its own to replace, so this is its only sign-in.

The flows' HTTP endpoints stay open: `httpNodeRoot` is `/api`, and paths under `/api/*` skip the Ployz login. An **http in** node with the URL `/hello` answers at `https://<your address>/api/hello`, so webhooks, devices and other apps can call it. Anything else your flows serve over HTTP, such as WebSocket nodes and Node-RED Dashboard pages, is under `/api` too, and public. Check callers inside the flow before you act on a request.

Other services in the same project can reach the editor on its private address without the Ployz login, so run only services you trust beside it.

## First run

1. Open your Node-RED address from the node-red service in the Ployz dashboard and choose **Continue with Ployz**.
2. Build a flow: **http in** (GET `/hello`) → **template** → **http response**, then choose **Deploy**.
3. Call `https://<your address>/api/hello`.

## Links

- [Node-RED documentation](https://nodered.org/docs/)
- [Running Node-RED under Docker](https://nodered.org/docs/getting-started/docker)
- [Node-RED on GitHub](https://github.com/node-red/node-red)
