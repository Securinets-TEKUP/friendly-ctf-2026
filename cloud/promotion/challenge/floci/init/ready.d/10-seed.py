#!/usr/bin/env python3
"""Seed the Promotion challenge."""

import json
import os

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

ENDPOINT = "http://127.0.0.1:4566"

PUBLIC_BUCKET = "promotion"
HANDOVER_KEY = "staff/handover.txt"

PRIVATE_BUCKET = "promotion-secure"
FLAG_KEY = "releases/v3/final.txt"

USER_NAME = "intern"
STAGING_ROLE = "promotion-staging"
RELEASE_ROLE = "promotion-release"

HANDOVER = """\
Venue crew handover
-------------------

The archive was moved into a restricted area before the crew left. The
temporary account below is all that is left in the handover folder.

That account cannot open the archive on its own. It can still read the
company directory and its own permissions.

AWS_ACCESS_KEY_ID     = {access_key}
AWS_SECRET_ACCESS_KEY = {secret_key}
"""

DECOYS = {
    "notes/old-notes.txt": "The v2 release was scrapped. Nothing to see here.\n",
    "notes/seating.txt": "Table 12 is reserved for the organizers.\n",
}


def doc(statements: list) -> str:
    return json.dumps({"Version": "2012-10-17", "Statement": statements})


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
        if exc.response.get("Error", {}).get("Code", "") != "EntityAlreadyExists":
            raise

    # A restart can leave the previous key behind. Rotate so the note always
    # matches the live key.
    for key in iam.list_access_keys(UserName=USER_NAME)["AccessKeyMetadata"]:
        iam.delete_access_key(UserName=USER_NAME, AccessKeyId=key["AccessKeyId"])

    created = iam.create_access_key(UserName=USER_NAME)["AccessKey"]
    return created["AccessKeyId"], created["SecretAccessKey"]


def trust_policy(principal_arn: str) -> str:
    return doc([{
        "Effect": "Allow",
        "Principal": {"AWS": principal_arn},
        "Action": "sts:AssumeRole",
    }])


def main() -> None:
    flag = os.environ["RCTF_FLAG"]
    account = os.environ.get("FLOCI_DEFAULT_ACCOUNT_ID", "000000000000")
    user_arn = f"arn:aws:iam::{account}:user/{USER_NAME}"
    staging_arn = f"arn:aws:iam::{account}:role/{STAGING_ROLE}"
    release_arn = f"arn:aws:iam::{account}:role/{RELEASE_ROLE}"

    s3 = s3_client()
    iam = iam_client()

    access_key, secret_key = issue_credentials(iam)

    # The intern may read IAM configuration so the role chain is discoverable,
    # but may only assume the first role. There is no direct path to the flag.
    iam.put_user_policy(
        UserName=USER_NAME,
        PolicyName="InternRead",
        PolicyDocument=doc([
            {
                "Effect": "Allow",
                "Action": [
                    "iam:ListRoles",
                    "iam:GetRole",
                    "iam:ListRolePolicies",
                    "iam:GetRolePolicy",
                ],
                "Resource": "*",
            },
            {"Effect": "Allow", "Action": "sts:AssumeRole", "Resource": staging_arn},
        ]),
    )

    # Each role can only hand off to the next one, or read one exact object.
    iam.create_role(
        RoleName=STAGING_ROLE,
        AssumeRolePolicyDocument=trust_policy(user_arn),
        Description="First hop in the release chain",
    )
    iam.put_role_policy(
        RoleName=STAGING_ROLE,
        PolicyName="PromoteToRelease",
        PolicyDocument=doc([{
            "Effect": "Allow", "Action": "sts:AssumeRole", "Resource": release_arn
        }]),
    )

    iam.create_role(
        RoleName=RELEASE_ROLE,
        AssumeRolePolicyDocument=trust_policy(staging_arn),
        Description="Release role with archive access",
    )
    iam.put_role_policy(
        RoleName=RELEASE_ROLE,
        PolicyName="ReadRelease",
        PolicyDocument=doc([{
            "Effect": "Allow",
            "Action": "s3:GetObject",
            "Resource": f"arn:aws:s3:::{PRIVATE_BUCKET}/{FLAG_KEY}",
        }]),
    )

    ensure_bucket(s3, PUBLIC_BUCKET)
    s3.put_object(
        Bucket=PUBLIC_BUCKET,
        Key=HANDOVER_KEY,
        Body=HANDOVER.format(access_key=access_key, secret_key=secret_key).encode(),
        ContentType="text/plain; charset=utf-8",
    )
    clear_public_access_block(s3, PUBLIC_BUCKET)
    s3.put_bucket_policy(
        Bucket=PUBLIC_BUCKET,
        Policy=doc([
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
        ]),
    )

    # Seed the archive before locking it down, otherwise the seeding
    # credential is denied by the policy it is about to install.
    ensure_bucket(s3, PRIVATE_BUCKET)
    s3.put_object(
        Bucket=PRIVATE_BUCKET,
        Key=FLAG_KEY,
        Body=flag.encode(),
        ContentType="text/plain; charset=utf-8",
    )
    for key, body in DECOYS.items():
        s3.put_object(
            Bucket=PRIVATE_BUCKET,
            Key=key,
            Body=body.encode(),
            ContentType="text/plain; charset=utf-8",
        )

    bucket_arn = f"arn:aws:s3:::{PRIVATE_BUCKET}"
    clear_public_access_block(s3, PRIVATE_BUCKET)
    s3.put_bucket_policy(
        Bucket=PRIVATE_BUCKET,
        Policy=doc([
            # The archive is never enumerable, not even by the release role.
            {
                "Sid": "NoListing",
                "Effect": "Deny",
                "Principal": "*",
                "Action": "s3:ListBucket",
                "Resource": bucket_arn,
            },
            # Nothing in the archive can be changed by any principal.
            {
                "Sid": "ReadOnly",
                "Effect": "Deny",
                "Principal": "*",
                "Action": ["s3:PutObject", "s3:DeleteObject", "s3:DeleteBucket"],
                "Resource": [bucket_arn, f"{bucket_arn}/*"],
            },
        ]),
    )

    print(
        f"seeded s3://{PUBLIC_BUCKET}/{HANDOVER_KEY} and "
        f"s3://{PRIVATE_BUCKET}/{FLAG_KEY}",
        flush=True,
    )


if __name__ == "__main__":
    main()
