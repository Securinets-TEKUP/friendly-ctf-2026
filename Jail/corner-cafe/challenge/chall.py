# 07 - Filter runs on raw text, Python runs on normalized identifiers
print('=== Corner Cafe ===')
print('Looks exactly like the place you visited yesterday.')
print()
BAD = ["open", "import", "eval", "exec", "system", "popen", "subprocess", "builtins", "flag"]
code = input("jail> ")
if any(b in code for b in BAD):
    print("nope"); raise SystemExit
print(eval(code))
