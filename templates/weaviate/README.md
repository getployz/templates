# Weaviate

Weaviate is a vector database for RAG, semantic and hybrid search. This template runs it with API-key auth on, using the key you choose at install, anonymous access off, and its collections on a volume.

## What gets deployed

- **weaviate** (`semitechnologies/weaviate:1.41.3`) with REST and GraphQL on port `8080`, which has the public address and the `/v1/.well-known/ready` healthcheck. gRPC listens on port `50051` of the private address.
- **weaviate-data** persistent volume (10 GB) for collections, objects and vectors.

## Install

In the Ployz dashboard, choose **Create**, pick Weaviate from the databases, fill in the **API key**, then **Stage template** and **Deploy**.

## First run

Weaviate has no sign-in page or web interface. Every request except the health checks needs your API key as `Authorization: Bearer <key>`; it signs in as the `admin` user.

1. `curl https://your-address/v1/meta -H "Authorization: Bearer <your key>"` answers with the version and modules.
2. From an app in the same project, connect the Python client with `weaviate.connect_to_custom(http_host=host, http_port=8080, http_secure=False, grpc_host=host, grpc_port=50051, grpc_secure=False, auth_credentials=Auth.api_key(key))`, create a collection, add objects with their vectors and search them with `query.near_vector`.

## Connect your app

In the app that stores embeddings, add `WEAVIATE_HOST` with `${{ weaviate.WEAVIATE_HOST }}`, `WEAVIATE_URL` with `${{ weaviate.WEAVIATE_URL }}` (REST on its private address) and `WEAVIATE_API_KEY` with `${{ weaviate.WEAVIATE_API_KEY }}`.

Weaviate's Python and TypeScript clients send queries over gRPC, which only the private address carries. From outside the project, use the REST and GraphQL API on the https address.

Weaviate keeps its own API key auth instead of the Ployz login, because apps call it with that key.
