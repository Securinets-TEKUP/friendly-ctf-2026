import os
import socketserver

ARTIFACTS_ZIP_SHA256 = (
    "bde72fc4fe74e6e22cfe59f8a2a7b9db4ccef2b88c01ff70e74211dae44b341a"
)

# (question, accepted answers) - answers are case-sensitive, exactly as in the evidence
QUESTIONS = [
    (
        "Verify evidence integrity.\n"
        "What is the SHA-256 hash of artifacts.zip?",
        [ARTIFACTS_ZIP_SHA256, ARTIFACTS_ZIP_SHA256.lower()],
    ),
    (
        "Examine the network traffic capture.\n"
        "What source IP address made the malicious requests to the portal?  (Format: IPv4 address)",
        ["172.20.0.1"],
    ),
    (
        "Examine the POST traffic hitting the portal.\n"
        "What HTTP method was used for the malicious requests?  (Format: uppercase method name)",
        ["POST"],
    ),
    (
        "Follow the TCP stream of the initial malicious POST request.\n"
        "What request header identifies the calls as React Server Actions?  (Format: exact header name)",
        ["Next-Action"],
    ),
    (
        "Correlate the Next.js version in app.log with vulnerability advisories.\n"
        "What CVE was exploited to gain initial access?  (Format: CVE-YYYY-NNNNN)",
        ["CVE-2025-55182"],
    ),
    (
        "Examine audit.log around the initial exploitation timestamp.\n"
        "What is the parent process ID (PPID) of the commands executed on the host?  (Format: integer)",
        ["29904"],
    ),
    (
        "Inspect the post-exploitation EXECVE records sharing that PPID.\n"
        "What was the first command executed after gaining access?  (Format: lowercase command name)",
        ["id"],
    ),
    (
        "Count the distinct commands executed during the discovery phase (excluding shell wrappers).\n"
        "How many commands were executed in total during discovery?  (Format: integer)",
        ["8"],
    ),
    (
        "Inspect the exfiltration payload delivery in the packet capture.\n"
        "What is the full path of the exfiltrated file?  (Format: absolute path)",
        ["/app/data/customer_export.csv"],
    ),
    (
        "Check the exfiltration request headers and C2 listener logs.\n"
        "What is the destination domain and port the data was sent to?  (Format: domain:port)",
        ["reactcdn.windowserrorapis.com:4443"],
    ),
    (
        "Examine the exfiltration transfer size.\n"
        "How many bytes of data were sent to the C2 server?  (Format: integer)",
        ["2169"],
    ),
    (
        "Inspect the in-process exfiltration code in the request payload.\n"
        "Which two Node.js built-in modules are used to read and send the file, in order?  "
        "(Format: mod1, mod2)",
        ["fs, net"],
    ),
    (
        "Check the timestamp of the exfiltration connection in the PCAP and exfil.log.\n"
        "At what time did the exfiltration connection occur?  (Format: HH:MM:SS UTC)",
        ["00:22:10"],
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