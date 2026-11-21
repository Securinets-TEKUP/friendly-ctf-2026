import os
import socketserver

HANDOUT_SHA256 = "F63116041287700427BC13161486E691C1CAB9AEFF39D432516197D525CD2DCF"

# (question, accepted answers) - answers are case-sensitive, exactly as in the evidence
QUESTIONS = [
    (
        'Verify evidence integrity.\nWhat is the SHA256 hash of handout.zip?',
        [HANDOUT_SHA256, HANDOUT_SHA256.lower()],
    ),
    (
        'The search led the victim to a malicious page disguised as a known web service.\nExamine Chrome History (urls table, title column).\nWhat is the IP:PORT of the server hosting the lure page?  (Format: IP:PORT)',
        ['192.168.0.226:8080'],
    ),
    (
        'The lure page (ClickFix) copies a command with a Base64 PowerShell payload (-e).\nDecode it. What is the full URL of the remote script?  (Format: https://...)',
        ['https://raw.githubusercontent.com/xDU00/gta6-update/main/verify.ps1'],
    ),
    (
        'Chrome timestamps are microseconds since 1601-01-01 UTC.\nIn the visits table, the THIRD visit to the lure page is visit_id=29.\nConvert its raw timestamp to UTC.  (Format: YYYY-MM-DD HH:MM:SS)',
        ['2026-11-19 01:53:55'],
    ),
    (
        "The stealer wrote a manifest (report.cfg), logged in PowerShell Operational\nevents (EID 4103). What is the victim's hostname?  (Format: exact hostname)",
        ['DESKTOP-91DLOAQ'],
    ),
    (
        'The stealer also exfiltrated the stolen archive through the Telegram Bot API.\nThe bot token was obfuscated inside the PowerShell script that ran on the host.\nRecover the script from the PowerShell logs and reconstruct the full bot token.\n(Format: NUMBERS:LETTERS, case-sensitive)',
        ['7483921056:AAHxK9v2mQp'],
    ),
    (
        "Data was also exfiltrated via DNS tunneling: XOR-encrypted, then Base32.\nThe key is NOT in the script. Find the 'data-cv-token' attribute in the lure\npage (from the PCAP) and Base64-decode it.  (Format: 0xNN)",
        ['0x42'],
    ),
    (
        'Among thousands of DNS queries, which base domain is the tunnel endpoint?\n(Format: domain.tld)',
        ['cdn-telemetry.xyz'],
    ),
    (
        'The malware staged stolen data in a temp directory before exfiltration.\nWhat is the full path of the staging directory?  (Format: Windows path)',
        ['C:\\Users\\salma\\AppData\\Local\\Temp\\sysdiag_20261114'],
    ),
    (
        "Final step. The first DNS exfil query is:\n    hdr.gers4lzd.cdn-telemetry.xyz\n'gers4lzd' is the victim username, XOR-encrypted then Base32-encoded.\nDecode it using the key from question 7.  (Format: plaintext)",
        ['salma'],
    ),
]


class Handler(socketserver.StreamRequestHandler):
    def say(self, text):
        self.wfile.write((text + "\n").encode())

    def handle(self):
        self.request.settimeout(300)
        self.say("author: xDU0")
        self.say("Answer all questions to get the flag.\n")
        try:
            for i, (question, answers) in enumerate(QUESTIONS, 1):
                self.say(f"[{i}/{len(QUESTIONS)}] {question}")
                for _ in range(3):
                    self.wfile.write(b"> ")
                    reply = self.rfile.readline().decode(errors="ignore").strip()
                    if reply in answers:
                        self.say("Correct.\n")
                        break
                    self.say("Incorrect.")
                else:
                    return
        except OSError:
            return
        self.say("Flag: " + os.environ.get("RCTF_FLAG", "flag-not-injected"))


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


with Server(("0.0.0.0", 29492), Handler) as server:
    server.serve_forever()
