# SeaweedFS

SeaweedFS is an open-source, S3-compatible object store, and a MinIO alternative now that the minio/minio repository is archived. This template serves the S3 API on its own https address, gives other services in the project a private endpoint with generated keys, and puts SeaweedFS's web admin behind your Ployz login.

## What gets deployed

- **seaweedfs** (`chrislusf/seaweedfs:4.57_large_disk`) running `weed mini`, with the S3 API public on port `8333` and a `/healthz` healthcheck. S3 access keys guard it, so it has no Ployz login.
- **seaweedfs-admin** (`caddy:2`), a proxy that serves SeaweedFS's web admin on its own address behind your Ployz login on every path.
- **seaweedfs-data** persistent volume (10 GB) mounted at `/data`.

The buckets you name at install (`files` by default) are created when SeaweedFS starts.

## Access keys

The template generates admin keys, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, on the seaweedfs service. They are sealed: other services in the project read them by reference, together with `S3_ENDPOINT` (the private address) and `S3_REGION`:

```
S3_ENDPOINT=${{ seaweedfs.S3_ENDPOINT }}
AWS_ACCESS_KEY_ID=${{ seaweedfs.AWS_ACCESS_KEY_ID }}
AWS_SECRET_ACCESS_KEY=${{ seaweedfs.AWS_SECRET_ACCESS_KEY }}
```

For your laptop, backups or apps elsewhere, make keys in the web admin under **Object Store → Users → Create User**, then use the user's key button and **View Secret** to copy them. Clients use region `us-east-1` with path-style addressing turned on.

## Security

Buckets are private by default: the S3 address answers only requests signed with a valid key, unless you hand out a presigned URL or add a bucket policy. The web admin has no password of its own (`-admin.password` is unset), so its public address is guarded by the Ployz login alone, and only members of your Ployz organization pass it. On the private network, SeaweedFS's admin and filer ports answer without a key, so any service on your Servers can reach them; run only services you trust beside it.

## First run

Open the seaweedfs-admin address from the dashboard and choose **Continue with Ployz**. Your buckets are under **Object Store → Buckets**, where you can browse and upload files; make access keys under **Object Store → Users**.

## Links

- [SeaweedFS on GitHub](https://github.com/seaweedfs/seaweedfs)
- [S3 API in SeaweedFS](https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API)
