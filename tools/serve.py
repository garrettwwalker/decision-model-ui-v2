"""Serve the mockup at http://localhost:8765/ for previewing.

HTML, CSS and JS are sent with Cache-Control: no-store so the browser always
shows the latest files; fonts and images may cache (no-store on fonts made
every reload flash the fallback face). Only this machine can reach it.

    python3 tools/serve.py
"""
import functools
import http.server
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8765


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.split("?")[0].endswith((".html", ".css", ".js", "/")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", PORT), functools.partial(Handler, directory=str(ROOT))
    )
    print(f"Serving {ROOT} at http://localhost:{PORT}/")
    server.serve_forever()
