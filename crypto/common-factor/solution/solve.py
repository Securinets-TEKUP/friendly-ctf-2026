from math import gcd
from Crypto.Util.number import long_to_bytes

exec(open("../handout/output.txt").read())  # loads e, n1, c1, n2, c2

p = gcd(n1, n2)
assert p != 1, "no shared factor found -- check gen.py"

q1 = n1 // p
d1 = pow(e, -1, (p - 1) * (q1 - 1))
m = pow(c1, d1, n1)

print(long_to_bytes(m).decode())
