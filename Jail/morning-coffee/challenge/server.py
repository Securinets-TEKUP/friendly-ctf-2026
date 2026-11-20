"""Generic TCP front-end for a pyjail challenge (Konata/rCTF style).

Writes the per-team flag from $RCTF_FLAG into /tmp/flag.txt at startup
(tmpfs, writable even though the rest of the filesystem is read_only),
then forks per connection and hands the client socket to a fresh
`python3 chall.py` via dup2 + execv -- this gives challenges that need
real OS-level stdio (like one that drops into pdb) a working terminal,
the same way socat would have, without needing socat installed.
"""
import os
import signal
import socketserver
import sys

PORT = 8998
TIMEOUT = 60  # seconds per connection
HERE = os.path.dirname(os.path.abspath(__file__))
CHALL = os.path.join(HERE, "chall.py")


def write_flag():
    flag = os.environ.get("RCTF_FLAG", "Securinets{flag-not-injected}")
    with open("/tmp/flag.txt", "w") as f:
        f.write(flag + "\n")
    os.chmod("/tmp/flag.txt", 0o444)
    os.chdir("/tmp")  # so chall.py's relative open("flag.txt") finds it


class JailHandler(socketserver.BaseRequestHandler):
    def handle(self):
        self.server.socket.close()  # child doesn't need the listening socket
        os.dup2(self.request.fileno(), 0)
        os.dup2(self.request.fileno(), 1)
        os.dup2(self.request.fileno(), 2)
        signal.alarm(TIMEOUT)
        os.execv(sys.executable, [sys.executable, "-u", CHALL])


class Server(socketserver.ForkingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    write_flag()
    signal.signal(signal.SIGCHLD, signal.SIG_IGN)  # auto-reap children
    with Server(("0.0.0.0", PORT), JailHandler) as server:
        server.serve_forever()
