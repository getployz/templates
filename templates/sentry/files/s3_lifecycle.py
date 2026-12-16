import os

import boto3

s3 = boto3.client(
    "s3",
    endpoint_url=os.environ["SENTRY_S3_ENDPOINT"],
    aws_access_key_id=os.environ["SENTRY_S3_ACCESS_KEY"],
    aws_secret_access_key=os.environ["SENTRY_S3_SECRET_KEY"],
    region_name="us-east-1",
)
days = int(os.environ["SENTRY_EVENT_RETENTION_DAYS"])
for bucket in ("nodestore", "profiles"):
    s3.put_bucket_lifecycle_configuration(
        Bucket=bucket,
        LifecycleConfiguration={"Rules": [{"ID": f"sentry-{bucket}", "Status": "Enabled", "Filter": {}, "Expiration": {"Days": days}}]},
    )
