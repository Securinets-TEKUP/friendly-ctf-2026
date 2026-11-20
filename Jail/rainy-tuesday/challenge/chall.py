# 05 - No underscores, tiny builtins
print('=== Rainy Tuesday ===')
print('Everything feels a little tied down today.')
print()
code = input("jail> ")
if "_" in code:
    print("nope"); raise SystemExit
print(eval(code, {"__builtins__": {"print": print, "getattr": getattr}}, {}))
