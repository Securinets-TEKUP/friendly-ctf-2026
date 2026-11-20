#!/usr/bin/env python3
"""Seed the 'Are You an Artichect ?' challenge.

Builds a deliberately scattered deployment: a public note, an underprivileged
account, two IAM roles, and a flag that exists only as a KMS ciphertext inside
a DynamoDB item. Nothing in one service is enough on its own.
"""

import base64
import json
import os

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

ENDPOINT = "http://127.0.0.1:4566"
ACCOUNT = os.environ.get("FLOCI_DEFAULT_ACCOUNT_ID", "000000000000")
REGION = "us-east-1"

PUBLIC_BUCKET = "blueprint"
HANDOFF_KEY = "handoff.txt"
QUEUE_NAME = "blueprint-tasks"
PARAM_NAME = "/blueprint/notes/design"
SECRET_NAME = "blueprint/manifest"
TABLE_NAME = "blueprint-vault"
ITEM_KEY = "release"

USER_NAME = "intern"
STAGING_ROLE = "blueprint-staging"
RELEASE_ROLE = "blueprint-release"

C = Config(
    s3={"addressing_style": "path", "signature_version": "s3v4"},
    retries={"max_attempts": 10, "mode": "standard"},
)


def client(service: str):
    return boto3.client(
        service,
        endpoint_url=ENDPOINT,
        region_name=REGION,
        aws_access_key_id="test",
        aws_secret_access_key="test",
        config=C,
    )


def doc(statements: list) -> str:
    return json.dumps({"Version": "2012-10-17", "Statement": statements})


def trust(principal_arn: str) -> str:
    return doc([{
        "Effect": "Allow",
        "Principal": {"AWS": principal_arn},
        "Action": "sts:AssumeRole",
    }])


def ignore(exc: ClientError, *codes: str) -> bool:
    return exc.response.get("Error", {}).get("Code", "") in codes


def ensure_user(iam) -> dict:
    try:
        iam.create_user(UserName=USER_NAME)
    except ClientError as exc:
        if not ignore(exc, "EntityAlreadyExists"):
            raise
    for key in iam.list_access_keys(UserName=USER_NAME)["AccessKeyMetadata"]:
        iam.delete_access_key(UserName=USER_NAME, AccessKeyId=key["AccessKeyId"])
    return iam.create_access_key(UserName=USER_NAME)["AccessKey"]


def ensure_role(iam, name: str, principal: str, description: str) -> None:
    try:
        iam.create_role(
            RoleName=name,
            AssumeRolePolicyDocument=trust(principal),
            Description=description,
        )
    except ClientError as exc:
        if not ignore(exc, "EntityAlreadyExists"):
            raise


def ensure_bucket(s3, name: str) -> None:
    try:
        s3.create_bucket(Bucket=name)
    except ClientError as exc:
        if not ignore(exc, "BucketAlreadyOwnedByYou", "BucketAlreadyExists"):
            raise


def ensure_queue(sqs, name: str) -> str:
    try:
        sqs.create_queue(QueueName=name)
    except ClientError as exc:
        if not ignore(exc, "QueueAlreadyExists"):
            raise
    return sqs.get_queue_url(QueueName=name)["QueueUrl"]


def ensure_table(ddb, name: str) -> None:
    try:
        ddb.create_table(
            TableName=name,
            AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}],
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}],
            BillingMode="PAY_PER_REQUEST",
        )
    except ClientError as exc:
        if not ignore(exc, "ResourceInUseException"):
            raise


def ensure_secret(sm, name: str, value: str) -> None:
    try:
        sm.create_secret(Name=name, SecretString=value)
    except ClientError as exc:
        if not ignore(exc, "ResourceExistsException"):
            raise
        sm.put_secret_value(SecretId=name, SecretString=value)


def main() -> None:
    flag = os.environ["RCTF_FLAG"]

    iam = client("iam")
    s3 = client("s3")
    sqs = client("sqs")
    ssm = client("ssm")
    sm = client("secretsmanager")
    ddb = client("dynamodb")
    kms = client("kms")

    staging_arn = f"arn:aws:iam::{ACCOUNT}:role/{STAGING_ROLE}"
    release_arn = f"arn:aws:iam::{ACCOUNT}:role/{RELEASE_ROLE}"
    user_arn = f"arn:aws:iam::{ACCOUNT}:user/{USER_NAME}"

    key = ensure_user(iam)

    # The only account that leaks. It can read IAM metadata, the queue and a
    # single parameter, and assume the first role. Nothing here touches the
    # vault, the secret, or the key directly.
    iam.put_user_policy(
        UserName=USER_NAME,
        PolicyName="Draft",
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
            {
                "Effect": "Allow",
                "Action": "sts:AssumeRole",
                "Resource": staging_arn,
            },
            {
                # ListQueues is a service-level action: Floci only honours it
                # with a wildcard resource, unlike the queue-specific actions.
                "Effect": "Allow",
                "Action": "sqs:ListQueues",
                "Resource": "*",
            },
            {
                "Effect": "Allow",
                "Action": [
                    "sqs:GetQueueUrl",
                    "sqs:ReceiveMessage",
                    "sqs:GetQueueAttributes",
                ],
                "Resource": f"arn:aws:sqs:{REGION}:{ACCOUNT}:{QUEUE_NAME}",
            },
            {
                "Effect": "Allow",
                "Action": "ssm:DescribeParameters",
                "Resource": "*",
            },
            {
                "Effect": "Allow",
                "Action": "ssm:GetParameter",
                "Resource": f"arn:aws:ssm:{REGION}:{ACCOUNT}:parameter/blueprint/notes/*",
            },
        ]),
    )

    # First hop: can open the manifest secret and hand off to the next role,
    # but cannot decrypt or read the vault.
    ensure_role(iam, STAGING_ROLE, user_arn, "Reviews the deployment manifest")
    iam.put_role_policy(
        RoleName=STAGING_ROLE,
        PolicyName="ReadManifest",
        PolicyDocument=doc([
            {
                "Effect": "Allow",
                "Action": "secretsmanager:GetSecretValue",
                "Resource": f"arn:aws:secretsmanager:{REGION}:{ACCOUNT}:secret:{SECRET_NAME}*",
            },
            {"Effect": "Allow", "Action": "sts:AssumeRole", "Resource": release_arn},
        ]),
    )

    key_id = kms.create_key(Description="Blueprint release key")["KeyMetadata"]["KeyId"]
    ciphertext = base64.b64encode(
        kms.encrypt(KeyId=key_id, Plaintext=flag.encode())["CiphertextBlob"]
    ).decode()

    # Second hop: trusts only the staging role. It is the only identity that
    # can read the vault item and use the key.
    ensure_role(iam, RELEASE_ROLE, staging_arn, "Opens the release vault")
    iam.put_role_policy(
        RoleName=RELEASE_ROLE,
        PolicyName="OpenVault",
        PolicyDocument=doc([
            {
                "Effect": "Allow",
                "Action": "dynamodb:GetItem",
                "Resource": f"arn:aws:dynamodb:{REGION}:{ACCOUNT}:table/{TABLE_NAME}",
            },
            {
                "Effect": "Allow",
                "Action": "kms:Decrypt",
                "Resource": f"arn:aws:kms:{REGION}:{ACCOUNT}:key/{key_id}",
            },
        ]),
    )

    # Public surface: one note, no pointers to what comes next.
    ensure_bucket(s3, PUBLIC_BUCKET)
    s3.put_object(
        Bucket=PUBLIC_BUCKET,
        Key=HANDOFF_KEY,
        Body=(
            "Crew handoff\n"
            "------------\n"
            "The deployment was left running. The temporary account below is\n"
            "still active, but it was never given access to the archive.\n\n"
            f"AWS_ACCESS_KEY_ID     = {key['AccessKeyId']}\n"
            f"AWS_SECRET_ACCESS_KEY = {key['SecretAccessKey']}\n"
        ).encode(),
        ContentType="text/plain; charset=utf-8",
    )
    try:
        s3.delete_public_access_block(Bucket=PUBLIC_BUCKET)
    except ClientError as exc:
        if not ignore(exc, "NoSuchPublicAccessBlockConfiguration"):
            raise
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

    # Each service holds only one coordinate of the next step.
    queue_url = ensure_queue(sqs, QUEUE_NAME)
    sqs.send_message(
        QueueUrl=queue_url,
        MessageBody="The routing table was retired. The design review was moved into the parameter store.",
    )
    ssm.put_parameter(
        Name=PARAM_NAME,
        Value=json.dumps({"secret": SECRET_NAME}),
        Type="String",
        Overwrite=True,
    )
    ensure_secret(
        sm,
        SECRET_NAME,
        json.dumps({"table": TABLE_NAME, "pk": ITEM_KEY}),
    )
    ensure_table(ddb, TABLE_NAME)
    ddb.put_item(
        TableName=TABLE_NAME,
        Item={"pk": {"S": ITEM_KEY}, "payload": {"S": ciphertext}},
    )

    print(
        f"seeded s3://{PUBLIC_BUCKET}/{HANDOFF_KEY}, {PARAM_NAME}, "
        f"{SECRET_NAME}, {TABLE_NAME}/{ITEM_KEY}",
        flush=True,
    )


if __name__ == "__main__":
    main()
