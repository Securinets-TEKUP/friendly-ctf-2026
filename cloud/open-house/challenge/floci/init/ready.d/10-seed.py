#!/usr/bin/env python3
"""Seed the Open House buckets with the per-team flag."""

import json
import os

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

ENDPOINT = "http://127.0.0.1:4566"

PUBLIC_BUCKET = "open-house"
WELCOME_KEY = "welcome.txt"

UNLISTED_BUCKET = "after-party"
FLAG_KEY = "souvenirs/closing-notes.txt"

WELCOME = """\
Welcome to the open house.

The tour is self-guided. After the venue reset, staff moved the closing
notes to the `after-party` bucket. The souvenir is filed under
`souvenirs/closing-notes.txt`.

Please leave the staff entrance as you found it.
"""

GUESTBOOK = """\
Launch night guestbook

41 guests signed in.
3 name tags were never collected.
1 coat is still waiting by the door.
"""

FLOORPLAN = """\
Main hall -> patio -> service corridor.
The last door is staff only.
"""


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


def main() -> None:
    flag = os.environ["RCTF_FLAG"]

    s3 = boto3.client(
        "s3",
        endpoint_url=ENDPOINT,
        region_name="us-east-1",
        aws_access_key_id="test",
        aws_secret_access_key="test",
        config=Config(
            s3={"addressing_style": "path"},
            retries={"max_attempts": 10, "mode": "standard"},
        ),
    )

    ensure_bucket(s3, PUBLIC_BUCKET)
    for key, body in (
        (WELCOME_KEY, WELCOME),
        ("guestbook.txt", GUESTBOOK),
        ("floorplan.txt", FLOORPLAN),
    ):
        s3.put_object(
            Bucket=PUBLIC_BUCKET,
            Key=key,
            Body=body.encode(),
            ContentType="text/plain; charset=utf-8",
        )

    clear_public_access_block(s3, PUBLIC_BUCKET)
    s3.put_bucket_policy(
        Bucket=PUBLIC_BUCKET,
        Policy=json.dumps(
            {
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
        ),
    )

    ensure_bucket(s3, UNLISTED_BUCKET)
    s3.put_object(
        Bucket=UNLISTED_BUCKET,
        Key=FLAG_KEY,
        Body=flag.encode(),
        ContentType="text/plain; charset=utf-8",
    )

    # The object is public, but the bucket is not listable. A caller needs the
    # exact key from the welcome note.
    clear_public_access_block(s3, UNLISTED_BUCKET)
    s3.put_bucket_policy(
        Bucket=UNLISTED_BUCKET,
        Policy=json.dumps(
            {
                "Version": "2012-10-17",
                "Statement": [
                    {
                        "Sid": "PublicObjectRead",
                        "Effect": "Allow",
                        "Principal": "*",
                        "Action": "s3:GetObject",
                        "Resource": f"arn:aws:s3:::{UNLISTED_BUCKET}/{FLAG_KEY}",
                    }
                ],
            }
        ),
    )

    print(
        f"seeded s3://{PUBLIC_BUCKET}/{WELCOME_KEY} and "
        f"s3://{UNLISTED_BUCKET}/{FLAG_KEY}",
        flush=True,
    )


if __name__ == "__main__":
    main()
