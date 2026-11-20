# The Parrot's Secret — Private Solution

**Category:** Crypto  
**Difficulty:** Easy

## Analysis

The clue about every letter having an opposite points to
the Atbash substitution cipher:

- A ↔ Z
- B ↔ Y
- C ↔ X
- ...
- M ↔ N

Applying Atbash directly does not reveal the flag. The ciphertext
also has another transformation: its characters were reversed.

## Solve

Undo the operations in reverse order:

1. Reverse the ciphertext.
2. Apply Atbash.

Atbash is its own inverse, so applying it once recovers the
original letters.

Run:

```bash
python3 solve.py
```

Expected output:

```text
[+] Recovered flag: Securinets{parr0t_sp3aks_atbash}
```

## Flag

`Securinets{parr0t_sp3aks_atbash}`

## Learning objectives

- Recognize the Atbash substitution cipher.
- Understand reversible transformations.
- Reverse the order of operations when decrypting.
