# WAHA

[WAHA](https://waha.devlike.pro) (WhatsApp HTTP API) is an open-source REST API for WhatsApp. Start a session, link a WhatsApp number to it by scanning a QR code, and your apps send and receive messages, media and group updates for that number over HTTP, with webhooks for incoming events. It ships a web dashboard and Swagger docs for every endpoint.

## What it deploys

- **waha** (`devlikeapro/waha`, GOWS engine) on port `3000`, public: the API with its Swagger docs at the address itself and the dashboard at `/dashboard`. It keeps nothing on disk, so it can move between Servers. The image is built for x86 (amd64) only; on an Arm Server, use the matching `gows-arm-` tag.
- **postgres**: sessions, their WhatsApp login keys, API keys and apps. WAHA creates one database per session next to its own.
- **s3** (SeaweedFS): media from received messages, in the `waha` bucket. WAHA serves it to your apps through its own address, behind the API key, so the bucket stays private.

## Inputs

- **API key**: your apps send it in the `X-Api-Key` header, and the dashboard uses it to reach the API.
- **Dashboard username** and **Dashboard password**: sign-in for the dashboard and the Swagger docs.

To change any of them later, set the variable on the waha service under Variables and deploy: `WAHA_API_KEY`, `WAHA_DASHBOARD_USERNAME` and `WHATSAPP_SWAGGER_USERNAME`, or `WAHA_DASHBOARD_PASSWORD` and `WHATSAPP_SWAGGER_PASSWORD`.

## First run

1. Open your address with `/dashboard` added and sign in with the dashboard username and password.
2. Under **Workers**, edit the **WAHA** row, paste your API key and save.
3. Under **Sessions**, choose **Start New**, then **Create & Start**. Choose the session's **Login** button and scan the QR code in WhatsApp on your phone under **Linked devices** → **Link a device**.
4. Send a message with `POST /api/sendText`, header `X-Api-Key: <your API key>`, body `{"session": "<session name>", "chatId": "<country code and number>@c.us", "text": "Hello"}`.

WAHA keeps its own API key and dashboard password instead of the Ployz login, because apps, webhooks and n8n call it directly. The template doesn't print QR codes to the logs (`WAHA_PRINT_QR=False`), since anyone who scans one links their phone to your session, and logs each request only at debug level (`WAHA_HTTP_LOG_LEVEL=debug`), since a request's log line includes an API key passed in the URL.

WAHA links numbers the way WhatsApp Web does, which WhatsApp's terms don't cover for automation; numbers that send spam or bulk messages can be banned.

## Links

- [Documentation](https://waha.devlike.pro/docs/overview/introduction/)
- [Configuration](https://waha.devlike.pro/docs/how-to/config/)
- [GitHub](https://github.com/devlikeapro/waha)
