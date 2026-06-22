"""Serve the frontend static files from the project root."""
from http.server import SimpleHTTPRequestHandler
from socketserver import TCPServer
from pathlib import Path

FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"
PORT = 8080

class FrontendHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)

if __name__ == "__main__":
    with TCPServer(("127.0.0.1", PORT), FrontendHandler) as httpd:
        print(f"Serving frontend at http://127.0.0.1:{PORT}")
        httpd.serve_forever()
