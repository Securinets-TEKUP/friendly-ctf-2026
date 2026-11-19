#!/usr/bin/env python3

known_plaintext = b"status=approved;user=guest;role=viewer"
known_ciphertext = bytes.fromhex(
    "a077fa8d664b0a906880c853b194bbf85882148739736334dfeb262e31a4e315"
    "6555e9a9ac67"
)
target_ciphertext = bytes.fromhex(
    "8066f88c615159946c83c152f79fbcf07283428077274933deac29372d97e55c"
    "6141"
)

# CTR encryption is a stream cipher: C = P XOR keystream.
keystream = bytes(c ^ p for c, p in zip(known_ciphertext, known_plaintext))
recovered = bytes(c ^ k for c, k in zip(target_ciphertext, keystream))

print(recovered.decode())
