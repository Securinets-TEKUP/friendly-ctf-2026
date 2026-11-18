from Crypto.Util.number import getPrime, bytes_to_long

p = getPrime(1024)
q = getPrime(1024)
N = p * q
e = 3

flag = b"Securinets{c3_unp4dd3d_r54_1s_d4ng3r0u5}"
m = bytes_to_long(flag)

c = pow(m, e, N)

with open("output.txt", "w") as f:
    f.write(f"N = {N}\n")
    f.write(f"e = {e}\n")
    f.write(f"c = {c}\n")
