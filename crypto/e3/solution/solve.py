#!/usr/bin/env python3
"""e3 solver — integer cube root of c (no key needed). Pure Python.
Usage: python solve.py [path/to/output.txt]
"""
import sys
import re


def iroot(x, k):
    """Exact integer k-th root of x if it is a perfect k-th power, else floor root."""
    if x < 0:
        raise ValueError
    hi = 1
    while hi ** k <= x:
        hi <<= 1
    lo = hi >> 1
    while lo < hi:
        mid = (lo + hi + 1) >> 1
        if mid ** k <= x:
            lo = mid
        else:
            hi = mid - 1
    return lo


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "../handout/output.txt"
    data = open(path).read()
    e = int(re.search(r"e\s*=\s*(\d+)", data).group(1))
    c = int(re.search(r"c\s*=\s*(\d+)", data).group(1))

    m = iroot(c, e)
    assert m ** e == c, "c is not a perfect e-th power — m**e may have exceeded n"
    flag = m.to_bytes((m.bit_length() + 7) // 8, "big")
    print("[+] Flag:", flag.decode())


if __name__ == "__main__":
    main()
