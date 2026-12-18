# RustFS

RustFS is an open-source, S3-compatible object store written in Rust, built as a replacement for MinIO now that MinIO no longer publishes community images. This template serves the S3 API on its own https address and the RustFS console on a second one, and gives other services in the project a private endpoint and the admin keys by reference.

## What gets deployed

- **rustfs** (`rustfs/rustfs:1.0.7`), with the S3 API public on port `9000` and RustFS's own `/health/ready` check. S3 keys guard it, so it has no Ployz login. Its console listens on `9001` on the private network.
- **rustfs-console** (`caddy:2`), a proxy that serves the console on its own address and sends a plain visit to `/` on to `/rustfs/console/`. The console has its own sign-in, so it has no Ployz login.
- **rustfs-data** persistent volume (10 GB) mounted at `/data`.

## Access keys

You choose the admin keys at install: the access key (`admin` by default) and the secret key. You sign in to the console with them, and they're `RUSTFS_ACCESS_KEY` and `RUSTFS_SECRET_KEY` on the rustfs service. Other services in the project read them by reference, with `S3_ENDPOINT` (the private address) and `S3_REGION`:

```
S3_ENDPOINT=${{ rustfs.S3_ENDPOINT }}
AWS_ACCESS_KEY_ID=${{ rustfs.RUSTFS_ACCESS_KEY }}
AWS_SECRET_ACCESS_KEY=${{ rustfs.RUSTFS_SECRET_KEY }}
```

For your laptop, backups or apps elsewhere, make narrower keys in the console under **Access Keys**. Clients use region `us-east-1` with path-style addressing turned on; the template doesn't serve bucket subdomains.

## Security

Buckets are private by default: both addresses answer only requests signed with a valid key, unless you hand out a presigned URL or add a bucket policy. The console's address is public, so pick a long secret key. To change it, delete `RUSTFS_SECRET_KEY` on the rustfs service, add it again as a Sealed, Exported variable with the new key, and deploy; RustFS reads its admin keys on every start.

## First run

Open the rustfs-console address from the dashboard and sign in with your access key and secret key. Create a bucket, upload a file, and make an access key for your app under **Access Keys**.

## Links

- [RustFS on GitHub](https://github.com/rustfs/rustfs)
- [RustFS documentation](https://docs.rustfs.com)
