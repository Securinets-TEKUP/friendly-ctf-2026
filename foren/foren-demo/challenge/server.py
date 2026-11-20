import os
import socketserver


QUESTIONS = (
  ("Which Windows log records process creation events?", "security"),
  ("What is the standard port for DNS?", "53"),
  ("Which file format commonly stores a Linux memory image?", "lime"),
)


class QuizHandler(socketserver.StreamRequestHandler):
  def handle(self):
    self.wfile.write(b"Ncat Forensics Quiz\n")
    self.wfile.write(b"Answer all questions correctly to receive the flag.\n\n")

    for question, expected in QUESTIONS:
      self.wfile.write(f"{question}\n> ".encode())
      answer = self.rfile.readline().decode(errors="replace").strip().lower()
      if answer != expected:
        self.wfile.write(b"Incorrect. Connection closed.\n")
        return

    flag = os.environ.get("RCTF_FLAG", "flag-not-injected")
    self.wfile.write(f"Correct. Flag: {flag}\n".encode())


class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address = True


with Server(("0.0.0.0", 8998), QuizHandler) as server:
  server.serve_forever()
