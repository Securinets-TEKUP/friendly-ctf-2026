# 02 - Empty builtins: no names available, only object introspection
print('=== Blue Umbrella ===')
print('Left behind on a bench, waiting for someone to notice it.')
print()
code = input("jail> ")
if "import" in code or "open" in code:
    print("nope"); raise SystemExit
print(eval(code, {"__builtins__": {}}, {}))
