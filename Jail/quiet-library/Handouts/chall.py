# 03 - Charset: no quotes, no spaces, no operators
print('=== Quiet Library ===')
print("Shh. Some rules just aren't meant to be broken.")
print()
import string
ALLOWED = set(string.ascii_lowercase + string.digits + "()._")
code = input("jail> ")
if not set(code) <= ALLOWED:
    print("nope"); raise SystemExit
print(eval(code))
