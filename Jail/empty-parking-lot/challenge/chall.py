# 08 - No parentheses. Multi-line statements, terminated by a line "END"
print('=== Empty Parking Lot ===')
print('Plenty of space, but nowhere obvious to park.')
print()
import sys
lines = []
while True:
    line = sys.stdin.readline()
    if not line or line.strip() == "END":
        break
    lines.append(line)
code = "".join(lines)
if "(" in code or ")" in code:
    print("nope"); raise SystemExit
exec(code, {})
