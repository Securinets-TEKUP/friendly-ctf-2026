# e3 — Solution (private)

**Category:** Crypto · **Difficulty:** Easy
**Flag:** `Securinets{th3_cub3_r00t_g1v3s_1t_4w4y}`

## The setup

Players get `output.txt` with `n`, `e = 3`, and `c`. Textbook RSA, no padding.

## The flaw

Encryption is `c = m**e mod n`. With `e = 3` and a short message, `m**3 < n`,
so the modular reduction never kicks in and `c` is just the plain integer
`m**3`. Recover `m` with an exact integer cube root — `n` and factoring are
irrelevant.

## Solve

```bash
python solve.py ../handout/output.txt
# [+] Flag: Securinets{th3_cub3_r00t_g1v3s_1t_4w4y}
```

Core idea:
```python
m = iroot(c, 3)          # exact integer cube root
assert m**3 == c
flag = m.to_bytes((m.bit_length()+7)//8, "big")
```

(Any tool works: Python, `sage: Integer(c).nth_root(3)`, `gmpy2.iroot(c,3)`, or
CyberChef's RSA/`ipow` route.)

## Teaching point

Low public exponent (`e = 3`) plus no padding is dangerous: if the plaintext is
small enough that `m**e < n`, the ciphertext is a perfect `e`-th power and leaks
the message directly. Real RSA uses OAEP padding so `m` is always near `n`'s
size. (Related: Håstad's broadcast attack when the same `m` is sent to several
`e = 3` recipients.)

## Files

- `generate.py` — regenerates `handout/output.txt` from the flag (keep private).
  `FLAG=... python generate.py`. The flag must satisfy `m**3 < n`; at 2048-bit
  `n` that's ~85 bytes of headroom, plenty.
- `solve.py` — the intended cube-root solver.
- Hand out **only** `handout/output.txt`.

## Note for organizers

Static flag (the flag is baked into `c`). Set the same value in `generate.py`
and in `kona.yaml`. Dynamic flags don't apply — the ciphertext is fixed.
