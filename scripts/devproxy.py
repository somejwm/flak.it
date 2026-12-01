"""Local stand-in for flak.it's Apache setup: the static video site (site/) at / and its files, everything
else proxied to the Next app. Run `npm run dev`, then: python scripts/devproxy.py site 8080 3000
and open http://localhost:8080 (set APP_URL=http://localhost:8080 in .env so sign-in works)."""
import http.client
import http.server
import os
import sys

STATIC_DIR, PORT, APP_PORT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
STATIC = {"/", "/index.html", "/app.js", "/catalog.js", "/styles.css", "/favicon.ico"}
HOP = {"connection", "keep-alive", "transfer-encoding", "te", "trailer", "upgrade", "proxy-authorization", "proxy-authenticate"}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=STATIC_DIR, **kw)

    def _static(self):
        path = self.path.split("?", 1)[0]
        return path in STATIC or path.startswith("/assets/")

    def _proxy(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0)) or None
        conn = http.client.HTTPConnection("127.0.0.1", APP_PORT, timeout=60)
        headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP}
        conn.request(self.command, self.path, body=body, headers=headers)
        resp = conn.getresponse()
        data = resp.read()
        self.send_response(resp.status, resp.reason)
        for k, v in resp.getheaders():
            if k.lower() not in HOP and k.lower() != "content-length":
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        return super().do_GET() if self._static() else self._proxy()

    def do_HEAD(self):
        return super().do_HEAD() if self._static() else self._proxy()

    do_POST = do_PUT = do_DELETE = do_PATCH = _proxy


if __name__ == "__main__":
    os.chdir(STATIC_DIR)
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
