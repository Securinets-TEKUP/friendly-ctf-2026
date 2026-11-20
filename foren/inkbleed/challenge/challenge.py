#!/usr/bin/env python3
import os, sys, math

FLAG = os.environ.get("RCTF_FLAG") or "Securinets{5b339c15802407f5cb0b162a5c97af59ed9abbabb58df0b1e88ff34a}"

BANNER_ART = '    ____       __ __                 _____  _____     __\n   / __ \\___  / // / ____  ___  ____/__  / |__  /____/ /\n  / /_/ / _ \\/ // /_/ __ \\/ _ \\/ ___/ / /   /_ </ __  / \n / _, _/  __/__  __/ /_/ /  __/ /    / /_____/ / /_/ /  \n/_/ |_|\\___/  /_/ / .___/\\___/_/    /____/____/\\__,_/   \n                 /_/                                    \n'
SUBTITLE = "Taieb's Tech Log  |  incident INB-2026-1119  |  DFIR"

QA = [('SHA-256 of the handout archive (handout.zip).  Format: Securinets{<64 hex>}', ['2034abeafe741ae70c1c1a5546c7a85ca72b6831cfebd22b8a076ce13eb78fdc']), ("Attacker's public IP address.  Format: Securinets{a.b.c.d}", ['198.51.100.77']), ("There are 2 related CVEs for this bug - give BOTH, joined by '_'.  Format: Securinets{CVE-YYYY-NNNNN_CVE-YYYY-NNNNN}", ['CVE-2026-129448_CVE-2026-82384', 'CVE-2026-82384_CVE-2026-129448']), ('Timestamp of the first exploitation attempt, EXACTLY as it appears in the logs.  Format: Securinets{HH:MM:SS}', ['03:34:12']), ('Name of the file the server downloaded from the attacker.  Format: Securinets{<name.ext>}', ['stage.sh']), ('Reverse-shell callback (decode what the server actually ran).  Format: Securinets{<ip>:<port>}', ['198.51.100.77:4443']), ('Username of the account the attacker created.  Format: Securinets{<username>}', ['svc-backup']), ('Full path of the cron persistence file.  Format: Securinets{/full/path}', ['/etc/cron.d/sys-update']), ('Database password from the stolen configuration.  Format: Securinets{<password>}', ['R0ller_DB_p4ss_2026']), ("MITRE ATT&CK chain: 4 technique IDs in order, joined by '_'.  Format: Securinets{Txxxx_Txxxx.xxx_Txxxx.xxx_Txxxx.xxx}", ['T1190_T1059.004_T1136.001_T1053.003'])]

def rainbow(s, freq=0.12, off=0):
    out, i = [], off
    for ch in s:
        if ch == "\n":
            out.append(ch); i = off; continue
        r = int(math.sin(freq * i + 0) * 127 + 128)
        g = int(math.sin(freq * i + 2 * math.pi / 3) * 127 + 128)
        b = int(math.sin(freq * i + 4 * math.pi / 3) * 127 + 128)
        out.append("\x1b[38;2;%d;%d;%dm%s" % (r, g, b, ch)); i += 1
    out.append("\x1b[0m")
    return "".join(out)

def norm(x):
    x = x.strip().lower()
    if x.startswith("securinets"):
        x = x[len("securinets"):]
    x = x.strip().strip("{}").strip()
    return x.replace("[.]", ".").replace("(.)", ".").replace("hxxp", "http")

def ask(prompt):
    sys.stdout.write(prompt)
    sys.stdout.flush()
    return input()

def main():
    sys.stdout.write(rainbow(BANNER_ART))
    sys.stdout.write("\x1b[1m" + SUBTITLE + "\x1b[0m\n")
    sys.stdout.write("Answer each question in order. The flag is revealed after the last correct answer.\n\n")
    sys.stdout.flush()
    total = len(QA)
    for i, (q, accepted) in enumerate(QA, 1):
        acc = [norm(a) for a in accepted]
        while True:
            try:
                a = ask("[%02d/%d] %s\n=> " % (i, total, q))
            except (EOFError, KeyboardInterrupt):
                sys.stdout.write("\n[!] Connection closed.\n"); sys.stdout.flush(); return
            if norm(a) in acc:
                sys.stdout.write("[+] Correct.\n\n"); sys.stdout.flush(); break
            sys.stdout.write("[-] Not quite. Re-check the evidence and try again.\n\n"); sys.stdout.flush()
    sys.stdout.write("=" * 56 + "\n")
    sys.stdout.write("All stages solved. Flag: " + FLAG + "\n")
    sys.stdout.flush()

if __name__ == "__main__":
    main()
