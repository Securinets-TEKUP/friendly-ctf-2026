from Crypto.Util.number import getPrime, bytes_to_long

FLAG = b"Securinets{gcd_breaks_everything}"
e = 65537

p = getPrime(1024)      # the shared, "accidentally reused" prime
q1 = getPrime(1024)
q2 = getPrime(1024)

n1 = p * q1
n2 = p * q2

m = bytes_to_long(FLAG)
assert m < min(n1, n2)

c1 = pow(m, e, n1)
c2 = pow(m, e, n2)

with open("../handout/output.txt", "w") as f:
    f.write(f"e = {e}\n")
    f.write(f"n1 = {n1}\n")
    f.write(f"c1 = {c1}\n")
    f.write(f"n2 = {n2}\n")
    f.write(f"c2 = {c2}\n")

print("wrote handout/output.txt")
