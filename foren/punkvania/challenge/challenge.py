#!/usr/bin/env python3
import os, sys, math

FLAG = os.environ.get("RCTF_FLAG") or "Securinets{6893ecff865ac042ff2ad2d41e63d06524b2961ce8b853a426e00bb9}"

BANNER_ART = '    ____       __ __                 _____  _____     __\n   / __ \\___  / // / ____  ___  ____/__  / |__  /____/ /\n  / /_/ / _ \\/ // /_/ __ \\/ _ \\/ ___/ / /   /_ </ __  / \n / _, _/  __/__  __/ /_/ /  __/ /    / /_____/ / /_/ /  \n/_/ |_|\\___/  /_/ / .___/\\___/_/    /____/____/\\__,_/   \n                 /_/                                    \n'
SUBTITLE = "PunkVania  |  Threat Intelligence"

QA = [('Identify the sender of the suspicious email', ['support@punkvania.com']), ('The suspicious email came from a custom domain. Identify its creation date.(Format : Month DAY, Year)', ['July 28, 2023']), ('The domain was registered just before the phishing email was sent. Which MITRE ATT&CK sub-technique of Resource Development corresponds to this activity?(Format : T****.***)', ['T1583.001']), ('Provide the archived URL of the PunkVania phishing site.', ['https://web.archive.org/web/20230728004401/https://punkvania.com']), ('The PunkVania project also maintained a Facebook profile to appear more legitimate. What was the display name of this page?', ['Artic Punk']), ('The landing page also promoted a Discord server for the community. What is the full Discord invite link shown?', ['https://discord.com/invite/cFAScycjJM']), ('The email/social engineering lure advertised a “beta test.” Which MITRE ATT&CK sub-technique of Resource Development corresponds to creating such a fake persona or content?(Format : T****.***)', ['T1585.001']), ('What is the name of the game the attackers wanted the victim to try?', ['PunkVania']), ('What was the SHA-256 hash of the malicious zip installer offered on the site?', ['204842694010bd1f3dc78741cf53690ec9bfcde80860fba0ecc93815b2da94ae']), ('Based on the hash 3610ef9aa2f76e449684abe6a2ffe45b4fc8f5d021044d6a5bf50d7632d84ce1, what is the real name of the malware?', ['PunkvaniaSetup.exe']), ('What was the time of malware creation? (yyyy-mm-dd HH-MM-SS)', ['2022-05-05 08:33:56']), ('what is the file size? (Format: <number> MB)', ['37.96 MB']), ("According to the CAPE sandbox behavioral analysis on VirusTotal, which MITRE ATT&CK technique ID was used for 'Steal Web Session Cookie'?", ['T1539']), ("The malware exhibited defense evasion behavior by removing traces of its activity. What is the MITRE ATT&CK technique ID for 'Indicator Removal' as reported in the CAPE sandbox results?", ['T1070'])]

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
