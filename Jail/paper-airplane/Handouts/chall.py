# 04 - Length limit
print('=== Paper Airplane ===')
print('It only needs a short runway to take off.')
print()
code = input("jail> ")
if len(code) > 12:
    print("too long"); raise SystemExit
print(eval(code))
