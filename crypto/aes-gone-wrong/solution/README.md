# Private solution — AES Gone Wrong

Flag: `Securinets{n0nc3_r3us3_br34ks_ctr}`

## Vulnerability

AES-CTR generates a keystream from the AES key and counter/nonce. Encryption is:

`C = P XOR K`

Reusing the same key and nonce repeats the keystream. Given one known plaintext/ciphertext pair:

`K = C_known XOR P_known`

Then recover the target plaintext:

`P_target = C_target XOR K`

The supplied `solve.py` performs these XOR operations and prints the flag. It does not need the AES key.

## Reproduction

Run `python encrypt.py` from this directory after installing `cryptography`. It reproduces both ciphertexts in the handout.

## Example


Known plaintext:  A
Known ciphertext: 20
Target ciphertext: 33


For this example, all values are hexadecimal.

ASCII A is 41 in hexadecimal.

So:
\[
K=41\oplus20=61
\]

Then:
\[
P_2=33\oplus61=52
\]