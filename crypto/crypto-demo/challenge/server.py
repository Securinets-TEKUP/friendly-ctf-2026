import base64
import json
import os
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa


PRIVATE_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
PRIVATE_PEM = PRIVATE_KEY.private_bytes(
    serialization.Encoding.PEM,
    serialization.PrivateFormat.PKCS8,
    serialization.NoEncryption(),
)
PUBLIC_KEY = PRIVATE_KEY.public_key()
PUBLIC_PEM = PUBLIC_KEY.public_bytes(
    serialization.Encoding.PEM,
    serialization.PublicFormat.SubjectPublicKeyInfo,
)
PUBLIC_DER = PUBLIC_KEY.public_bytes(
    serialization.Encoding.DER,
    serialization.PublicFormat.SubjectPublicKeyInfo,
)
PUBLIC_HMAC_KEY = PUBLIC_KEY.public_numbers().n.to_bytes(256, "big")


def encode_b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def issue_user_token():
    return jwt.encode(
        {"sub": "guest", "role": "user"},
        PRIVATE_PEM,
        algorithm="RS256",
    )


class Handler(BaseHTTPRequestHandler):
    def send_json(self, payload, status=HTTPStatus.OK):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path, _, query = self.path.partition("?")
        params = {key: values[0] for key, values in parse_qs(query).items()}

        if path == "/":
            self.send_json({
                "service": "support-portal",
                "routes": ["/token", "/public", "/admin?token=<jwt>"],
            })
            return

        if path == "/token":
            self.send_json({"token": issue_user_token()})
            return

        if path == "/public":
            self.send_json({
                "public_key_pem": PUBLIC_PEM.decode(),
                "public_key_modulus_b64": encode_b64(PUBLIC_HMAC_KEY),
            })
            return

        if path == "/admin":
            token = params.get("token", "")
            try:
                header = jwt.get_unverified_header(token)
                algorithm = header.get("alg")
                if algorithm == "HS256":
                    # The RSA public modulus is incorrectly reused as an HMAC secret.
                    key = PUBLIC_HMAC_KEY
                elif algorithm == "RS256":
                    key = PUBLIC_PEM
                else:
                    self.send_json({"error": "unsupported algorithm"}, HTTPStatus.UNAUTHORIZED)
                    return
                claims = jwt.decode(token, key, algorithms=[algorithm])
            except (jwt.PyJWTError, ValueError, UnicodeError):
                self.send_json({"error": "invalid token"}, HTTPStatus.UNAUTHORIZED)
                return

            if claims.get("role") == "admin":
                self.send_json({"flag": os.environ.get("RCTF_FLAG", "flag-not-injected")})
            else:
                self.send_json({"error": "administrator role required"}, HTTPStatus.FORBIDDEN)
            return

        self.send_json({"error": "not found"}, HTTPStatus.NOT_FOUND)


HTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
