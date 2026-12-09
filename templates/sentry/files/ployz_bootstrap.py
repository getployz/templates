import os
import time

import boto3
from botocore.exceptions import ClientError

s3 = boto3.client(
    "s3",
    endpoint_url=os.environ["SENTRY_S3_ENDPOINT"],
    aws_access_key_id=os.environ["SENTRY_S3_ACCESS_KEY"],
    aws_secret_access_key=os.environ["SENTRY_S3_SECRET_KEY"],
    region_name="us-east-1",
)

for attempt in range(30):
    try:
        existing = {b["Name"] for b in s3.list_buckets().get("Buckets", [])}
        break
    except Exception as e:  # the store may still be starting
        print(f"waiting for S3: {e}")
        time.sleep(2)
else:
    raise SystemExit("S3 store never answered")

for bucket in ("nodestore", "files", "profiles"):
    if bucket in existing:
        continue
    try:
        s3.create_bucket(Bucket=bucket)
        print(f"created bucket {bucket}")
    except ClientError as e:
        if e.response["Error"]["Code"] not in ("BucketAlreadyOwnedByYou", "BucketAlreadyExists"):
            raise
