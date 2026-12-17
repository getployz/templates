# Milvus

Milvus is a vector database for RAG, semantic and hybrid search. This template runs Milvus standalone with user authentication on, signing `root` in with the password you choose at install, and keeps its collection data in S3.

## What gets deployed

- **milvus** (`milvusdb/milvus:v3.0.8`) in standalone mode, with gRPC and the REST API on port `19530`, which has the public address. Its health check is `/healthz` on port `9091`, which only the private network reaches. Its metadata lives in Milvus's embedded etcd, which listens only inside the container, and its write-ahead log goes to S3 through Woodpecker.
- **milvus-data** persistent volume (5 GB) for the embedded etcd and local caches.
- **s3** (SeaweedFS, from the shared `seaweedfs()` block) holding collection data, indexes and the write-ahead log in the `milvus` bucket, on the **s3-data** volume.

## Install

In the Ployz dashboard, choose **Create**, pick Milvus from the databases, fill in the **Root password**, then **Stage template** and **Deploy**.

## First run

Milvus has no sign-in page or web interface. Every request needs your password, sent as `Authorization: Bearer root:<password>`.

1. `curl -X POST https://your-address/v2/vectordb/collections/list -H "Authorization: Bearer root:<password>" -d '{}'` answers `{"code":0,"data":[]}`.
2. Create a collection with `POST /v2/vectordb/collections/create` and `{"collectionName": "quick", "dimension": 4}`, insert vectors with `POST /v2/vectordb/entities/insert`, and search them with `POST /v2/vectordb/entities/search`.

## Connect your app

In the app that stores embeddings, add `MILVUS_URI` with `${{ milvus.MILVUS_URI }}`, its private address, and `MILVUS_TOKEN` with `root:` followed by your password. pymilvus connects with `MilvusClient(uri=..., token=...)`. The milvus service also exports `MILVUS_USER` and `MILVUS_PASSWORD` for clients that take them apart.

Milvus's SDKs speak gRPC, which only the private address carries. From outside the project, use the REST API on the https address.

Milvus keeps its own authentication instead of the Ployz login, because apps call it with a user and password.

## Links

- [Milvus documentation](https://milvus.io/docs)
- [RESTful API reference](https://milvus.io/api-reference/restful/v3.0.x/About.md)
- [Source on GitHub](https://github.com/milvus-io/milvus)
