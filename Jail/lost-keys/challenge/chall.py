# 06 - AST filter
print('=== Lost Keys ===')
print("Somewhere in this house, there's a way back in.")
print()
import ast
BAD_NAMES = {"open", "eval", "exec", "compile", "input", "breakpoint", "help"}
code = input("jail> ")
tree = ast.parse(code, mode="eval")
for n in ast.walk(tree):
    if isinstance(n, ast.Attribute) and "__" in n.attr:
        print("nope: attr"); raise SystemExit
    if isinstance(n, ast.Name) and ("__" in n.id or n.id in BAD_NAMES):
        print("nope: name"); raise SystemExit
print(eval(compile(tree, "<jail>", "eval")))
