import os

def xor_bytes(data, key):
    return bytes([d ^ k for d, k in zip(data, key)])

keystream = os.urandom(64)

msg1 = b"ADMIN_BROADCAST: System maintenance scheduled at 02:00 UTC."
msg2 = b"<REDACTED FLAG!>"

c1 = xor_bytes(msg1, keystream)
c2 = xor_bytes(msg2, keystream)

with open("intercepted.txt", "w") as f:
    f.write(f"C1: {c1.hex()}\n")
    f.write(f"C2: {c2.hex()}\n")
