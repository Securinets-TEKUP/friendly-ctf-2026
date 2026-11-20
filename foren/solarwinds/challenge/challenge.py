#!/usr/bin/env python3
import os, sys, math

FLAG = os.environ.get("RCTF_FLAG") or "Securinets{1ae6c9dae6a76aee77375f38402ee1e87936d36e7eb8e071154b36f7}"

BANNER_ART = '    ____       __ __                 _____  _____     __\n   / __ \\___  / // / ____  ___  ____/__  / |__  /____/ /\n  / /_/ / _ \\/ // /_/ __ \\/ _ \\/ ___/ / /   /_ </ __  / \n / _, _/  __/__  __/ /_/ /  __/ /    / /_____/ / /_/ /  \n/_/ |_|\\___/  /_/ / .___/\\___/_/    /____/____/\\__,_/   \n                 /_/                                    \n'
SUBTITLE = "SolarWinds  |  Threat Intelligence"

QA = [("The suspicious email came from a custom domain. Identify the sender's email address from the email headers.", ['solarwinds-update@avsvmcloud[.]com']), ("The domain in the sender's address was likely registered by the threat actor for this campaign. What is the creation date of the domain ? flag format :*/**/****", ['7/25/2018']), ("What IPv4 address was associated with the domain 'avsvmcloud.com' during the SolarWinds campaign?", ['20.140.0.1']), ('Registering domains for use in operations is a common preparation activity. Which MITRE ATT&CK sub-technique (ID) corresponds to Acquire Infrastructure: Domains ? flag format: T****.***', ['T1583.001']), ('Determining the creation time of the malware can provide insights into its origin. What was the time of malware creation? (yyyy-mm-dd HH-MM-SS)', ['2020-03-24 08:52:34']), ('What is the file type of this malicious DLL ?', ['PE32']), ('What is the full filename of the malicious SolarWinds DLL that was trojanized in the supply chain attack?', ['SolarWinds.Orion.Core.BusinessLayer.dll']), ('Based on intelligence community assessments, which advanced persistent threat (APT) group is primarily attributed to carrying out the SolarWinds campaign? flag format: *****', ['APT29']), ("Which nation-state's foreign intelligence service is APT29 (the group from the previous question) believed to be a part of?", ['Russia']), ('APT29 used a loader (malware) where they used 7-zip to decode it. What is its MITRE ATT&CK software ID? flag format: S****', ['S0565']), ('The SolarWinds attack is a classic example of a software supply chain attack. What is the ID of the MITRE ATT&CK sub-technique that describes it ? flag format: T****.***', ['T1195.002']), ('After establishing initial access, the threat actors used a Windows management tool to establish persistence on victim systems. Which MITRE ATT&CK sub-technique (ID) involves creating or modifying WMI event subscriptions?T****.***', ['T1546.003'])]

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
