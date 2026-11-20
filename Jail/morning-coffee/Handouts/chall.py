# 01 - Blacklist: substring filter + eval
print('=== Morning Coffee ===')
print('A quiet start to the day. Nothing suspicious here.')
print()
BAD = ["import", "os", "system", "subprocess", "flag"]
code = input("jail> ")
if any(b in code for b in BAD):
    print("nope"); raise SystemExit
print(eval(code))
