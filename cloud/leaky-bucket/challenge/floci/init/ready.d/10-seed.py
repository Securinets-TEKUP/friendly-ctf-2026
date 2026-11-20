#!/usr/bin/env python3
"""Seed the Leaky Bucket challenge."""

import json
import os

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

ENDPOINT = "http://127.0.0.1:4566"

PUBLIC_BUCKET = "leaky-bucket"
WELCOME_KEY = "welcome.txt"
CREDENTIALS_KEY = "staff/credentials.txt"

PRIVATE_BUCKET = "leaky-bucket-vault"
FLAG_KEY = "private/flag.txt"

USER_NAME = "intern"

WELCOME = """\
Venue crew handover

The network is decommissioned, but the archive team still needs the launch
paperwork. The temporary crew credentials are filed under
`staff/credentials.txt`.

This bucket was left public so the handover could finish after the crew left.
"""

CREDENTIALS = """\
Crew account credentials (read-only)
------------------------------------
AWS_ACCESS_KEY_ID     = {access_key}
AWS_SECRET_ACCESS_KEY = {secret_key}

The launch paperwork lives in the `{bucket}` bucket:
  {key}
"""


def s3_client():
    return boto3.client(
        "s3",
        endpoint_url=ENDPOINT,
        region_name="us-east-1",
        aws_access_key_id="test",
        aws_secret_access_key="test",
        config=Config(
            s3={"addressing_style": "path"},
            signature_version="s3v4",
            retries={"max_attempts": 10, "mode": "standard"},
        ),
    )


def iam_client():
    return boto3.client(
        "iam",
        endpoint_url=ENDPOINT,
        region_name="us-east-1",
        aws_access_key_id="test",
        aws_secret_access_key="test",
        config=Config(
            signature_version="v4",
            retries={"max_attempts": 10, "mode": "standard"},
        ),
    )


def ensure_bucket(s3, name: str) -> None:
    try:
        s3.create_bucket(Bucket=name)
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "")
        if code not in {"BucketAlreadyOwnedByYou", "BucketAlreadyExists"}:
            raise


def clear_public_access_block(s3, name: str) -> None:
    # New buckets inherit Block Public Access with all four settings on, so a
    # public bucket policy is refused until the block is removed.
    try:
        s3.delete_public_access_block(Bucket=name)
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "")
        if code != "NoSuchPublicAccessBlockConfiguration":
            raise


def issue_credentials(iam):
    try:
        iam.create_user(UserName=USER_NAME)
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "")
        if code != "EntityAlreadyExists":
            raise

    # A restart can leave the previous key behind. Rotate so the note always
    # matches the live key.
    for key in iam.list_access_keys(UserName=USER_NAME)["AccessKeyMetadata"]:
        iam.delete_access_key(UserName=USER_NAME, AccessKeyId=key["AccessKeyId"])

    created = iam.create_access_key(UserName=USER_NAME)["AccessKey"]
    return created["AccessKeyId"], created["SecretAccessKey"]


def public_policy() -> dict:
    return {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "PublicList",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:ListBucket",
                "Resource": f"arn:aws:s3:::{PUBLIC_BUCKET}",
            },
            {
                "Sid": "PublicRead",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": f"arn:aws:s3:::{PUBLIC_BUCKET}/*",
            },
        ],
    }


def private_policy(account: str) -> dict:
    principal = f"arn:aws:iam::{account}:user/{USER_NAME}"
    bucket_arn = f"arn:aws:s3:::{PRIVATE_BUCKET}"
    return {
        "Version": "2012-10-17",
        "Statement": [
            # The bucket must not be enumerable, even by the leaked key.
            {
                "Sid": "NoListing",
                "Effect": "Deny",
                "Principal": "*",
                "Action": "s3:ListBucket",
                "Resource": bucket_arn,
            },
            # The crew key is read-only. This also keeps a player from
            # overwriting the flag in their own instance.
            {
                "Sid": "ReadOnly",
                "Effect": "Deny",
                "Principal": "*",
                "Action": ["s3:PutObject", "s3:DeleteObject", "s3:DeleteBucket"],
                "Resource": [bucket_arn, f"{bucket_arn}/*"],
            },
            # IAM enforcement is off, so signed requests are allowed unless a
            # policy explicitly denies them. This deny is what makes the
            # leaked key the only credential that works.
            {
                "Sid": "DenyOthers",
                "Effect": "Deny",
                "Principal": "*",
                "Action": "s3:*",
                "Resource": [bucket_arn, f"{bucket_arn}/*"],
                "Condition": {
                    "StringNotEquals": {"aws:PrincipalArn": principal}
                },
            },
            {
                "Sid": "InternRead",
                "Effect": "Allow",
                "Principal": {"AWS": principal},
                "Action": "s3:GetObject",
                "Resource": f"{bucket_arn}/{FLAG_KEY}",
            },
        ],
    }


def main() -> None:
    flag = os.environ["RCTF_FLAG"]
    account = os.environ.get("FLOCI_DEFAULT_ACCOUNT_ID", "000000000000")

    s3 = s3_client()
    iam = iam_client()

    access_key, secret_key = issue_credentials(iam)

    ensure_bucket(s3, PUBLIC_BUCKET)
    s3.put_object(
        Bucket=PUBLIC_BUCKET,
        Key=WELCOME_KEY,
        Body=WELCOME.encode(),
        ContentType="text/plain; charset=utf-8",
    )
    s3.put_object(
        Bucket=PUBLIC_BUCKET,
        Key=CREDENTIALS_KEY,
        Body=CREDENTIALS.format(
            access_key=access_key,
            secret_key=secret_key,
            bucket=PRIVATE_BUCKET,
            key=FLAG_KEY,
        ).encode(),
        ContentType="text/plain; charset=utf-8",
    )

    clear_public_access_block(s3, PUBLIC_BUCKET)
    s3.put_bucket_policy(Bucket=PUBLIC_BUCKET, Policy=json.dumps(public_policy()))

    # Seed the private bucket before locking it down, otherwise the seeding
    # credential is denied by the policy it is about to install.
    ensure_bucket(s3, PRIVATE_BUCKET)
    s3.put_object(
        Bucket=PRIVATE_BUCKET,
        Key=FLAG_KEY,
        Body=flag.encode(),
        ContentType="text/plain; charset=utf-8",
    )

    clear_public_access_block(s3, PRIVATE_BUCKET)
    s3.put_bucket_policy(
        Bucket=PRIVATE_BUCKET, Policy=json.dumps(private_policy(account))
    )

    print(
        f"seeded s3://{PUBLIC_BUCKET}/{CREDENTIALS_KEY} and "
        f"s3://{PRIVATE_BUCKET}/{FLAG_KEY}",
        flush=True,
    )


if __name__ == "__main__":
    main()
