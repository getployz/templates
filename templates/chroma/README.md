# Chroma

Chroma is an open-source vector database for AI apps: collections of documents, embeddings and metadata that you query by similarity. This template runs a Chroma server on the private network, with a gateway in front that requires the access token you choose at install, and keeps the collections on a volume.

## What gets deployed

- **chroma** (`caddy:2`) on port `8000` with a public address. It forwards a request to Chroma only when it carries your token as `Authorization: Bearer <token>` or `X-Chroma-Token: <token>`, and answers `401` otherwise. `/api/v2/heartbeat` is open, for health checks.
- **chroma-server** (`chromadb/chroma:1.5.9`) on port `8000` of the private network only, with the `/api/v2/heartbeat` health check.
- **chroma-data** persistent volume (10 GB) for collections.

## Install

In the Ployz dashboard, choose **Create**, pick Chroma from the templates, fill in the **Access token** (at least 32 letters, digits, dashes or underscores), then **Stage template** and **Deploy**.

## First run

Chroma has no web interface. Connect from Python:

```python
import chromadb

client = chromadb.HttpClient(
    host="your-address",
    port=443,
    ssl=True,
    headers={"Authorization": "Bearer <your token>"},
)
docs = client.get_or_create_collection("docs")
docs.add(ids=["1", "2"], embeddings=[[0.1, 0.2, 0.3], [0.9, 0.8, 0.7]], documents=["Ployz", "Chroma"])
print(docs.query(query_embeddings=[[0.1, 0.2, 0.3]], n_results=1))
```

## Why a gateway

Chroma removed its built-in authentication in 1.0, and the `CHROMA_SERVER_AUTHN_*` variables from older guides are ignored, so a Chroma server on a public address answers anyone. The gateway does the token check with the same headers the old auth used, on the public address. Chroma itself has no auth of its own, so any service on your Servers can still reach the chroma-server service's private address without the token: run only services you trust there.

Chroma keeps its token auth instead of the Ployz login, because apps and scripts call it with the token.

## Connect your app

In the same project, add `CHROMA_URL` with `${{ chroma.CHROMA_URL }}` (the gateway's private address) and `CHROMA_TOKEN` with `${{ chroma.CHROMA_TOKEN }}`, and send the token as a bearer token. From outside, use the https address on port 443.

## Links

- [Chroma documentation](https://docs.trychroma.com)
- [Chroma on GitHub](https://github.com/chroma-core/chroma)
