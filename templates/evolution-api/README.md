# Evolution API

[Evolution API](https://evolution-api.com) is a source-available REST API for WhatsApp. Create an instance, link a WhatsApp number to it by scanning a QR code, and your apps send and receive messages, media and group updates for that number over HTTP, with webhooks or a websocket for incoming events. It also runs the official WhatsApp Business Cloud API and connects to Chatwoot, Typebot, n8n, Dify and OpenAI bots.

## What it deploys

- **evolution-api** (`evoapicloud/evolution-api`) on port `8080`, public: the API and its Manager web UI at `/manager`. Each start applies Evolution API's database migrations first. It keeps nothing on disk, so it can move between Servers.
- **postgres**: instances, instance tokens, the login keys of each linked number, messages, contacts and chats.
- **redis**: the session cache Evolution API reads while a number is connected.

## Inputs

- **API key**: the global key. Your apps send it in the `apikey` header, and you sign in to the Manager with it. It can create, connect and delete every instance, so use a long random string. To change it later, set a new `AUTHENTICATION_API_KEY` on the evolution-api service under Variables and deploy.

## First run

1. Open your address with `/manager` added. The server URL is filled in; enter your API key as the global API key and choose **Login**.
2. Choose **Instance +**, name it, keep the **Baileys** channel and save.
3. Open the instance by its name and choose **Get QR Code**. In WhatsApp on your phone, go to **Linked devices** → **Link a device** and scan it.
4. Send a message with `POST /message/sendText/<instance>`, header `apikey: <your API key>`, body `{"number": "<country code and number>", "text": "Hello"}`.

Evolution API keeps its own API key instead of the Ployz login, because apps, webhooks and integrations call it directly. The template logs errors, warnings and info only: the `LOG` level would print each QR code to the logs, and anyone who scans it links their phone to your instance.

Media in incoming messages isn't copied to storage; fetch it when you need it with `POST /chat/getBase64FromMediaMessage/<instance>`.

## Links

- [Documentation](https://doc.evolution-api.com)
- [API reference](https://doc.evolution-api.com/v2/api-reference)
- [GitHub](https://github.com/EvolutionAPI/evolution-api)
