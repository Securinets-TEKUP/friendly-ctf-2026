#!/usr/bin/env python3
# Reproduces the challenge ciphertexts.
# Dependency: pip install cryptography

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

KEY = bytes.fromhex("4f3a9c1d7e2b6a8055d4c3b2910fe8a7")
NONCE = bytes.fromhex("00112233445566778899aabbccddeeff")

known = b"status=approved;user=guest;role=viewer"
secret = b"Securinets{n0nc3_r3us3_br34ks_ctr}"

def encrypt(plaintext: bytes) -> bytes:
    encryptor = Cipher(algorithms.AES(KEY), modes.CTR(NONCE)).encryptor()
    return encryptor.update(plaintext) + encryptor.finalize()

print("known_message_ciphertext:", encrypt(known).hex())
print("target_message_ciphertext:", encrypt(secret).hex())
