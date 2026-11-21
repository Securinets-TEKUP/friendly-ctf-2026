# common-factor — Writeup

## Category
crypto

## Flag
Securinets{gcd_breaks_everything}

## Challenge files
- `handout/output.txt` — two RSA public keys (n1, n2, shared e) and
  one ciphertext from each.

## Intended solution

1. Notice two independent-looking RSA moduli are provided.
2. Compute `gcd(n1, n2)`. Since both moduli were generated from a
   shared, broken entropy source, they share one prime factor `p`.
3. Recover the second factor: `q1 = n1 // p`.
4. Compute the private exponent: `d1 = pow(e, -1, (p-1)*(q1-1))`.
5. Decrypt: `m = pow(c1, d1, n1)`.
6. Convert to bytes to recover the flag.

## Verification (pre-release checklist)
- [ ] `gcd(n1, n2)` returns a prime, not 1.
- [ ] `solve.py` run against `handout/output.txt` prints the flag exactly.
- [ ] `strings handout/output.txt | grep Securinets` returns nothing
      (flag is only recoverable via decryption, not left in plaintext).
