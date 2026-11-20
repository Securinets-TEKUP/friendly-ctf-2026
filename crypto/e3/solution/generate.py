#!/usr/bin/env python3
"""Generator for the e3 challenge (PRIVATE — contains the flag).
Produces handout/output.txt with n, e, c. Pure Python, no dependencies.

The vulnerability: e = 3 and the message is short, so m**3 < n. No modular
reduction happens, so c == m**3 as an ordinary integer and a cube root recovers m.
"""
import os
import secrets

FLAG = os.environ.get("FLAG", "Securinets{th3_cub3_r00t_g1v3s_1t_4w4y}")
E = 3
BITS = 1024  # per prime -> 2048-bit modulus


def is_probable_prime(n, k=40):
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, r = n - 1, 0
    while d % 2 == 0:
        d //= 2
        r += 1
    for _ in range(k):
        a = secrets.randbelow(n - 3) + 2
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(r - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def gen_prime(bits):
    while True:
        p = secrets.randbits(bits) | (1 << (bits - 1)) | 1
        # need 3 coprime to (p-1) so e=3 is a valid exponent
        if p % 3 != 1 and is_probable_prime(p):
            return p


def main():
    m = int.from_bytes(FLAG.encode(), "big")
    p, q = gen_prime(BITS), gen_prime(BITS)
    n = p * q
    assert m ** 3 < n, "flag too long: m**3 must be < n for the intended cube-root solve"
    c = pow(m, E, n)
    assert c == m ** 3, "sanity: no reduction occurred"

    out = os.path.join(os.path.dirname(__file__), "..", "handout", "output.txt")
    with open(out, "w") as f:
        f.write("# Postcard's lazy crypto intern encrypted the admin note with RSA.\n")
        f.write("# \"e=3 is faster, and smaller is better, right?\"\n\n")
        f.write(f"n = {n}\n")
        f.write(f"e = {E}\n")
        f.write(f"c = {c}\n")
    print("[+] wrote", os.path.normpath(out))
    print("[+] m**3 < n:", m ** 3 < n, "| flag bytes:", len(FLAG))


if __name__ == "__main__":
    main()
