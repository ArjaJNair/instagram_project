"""Serve the frontend static files from the project root."""
from http.server import SimpleHTTPRequestHandler
from socketserver import TCPServer
from pathlib import Path
import socket

FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"
DEFAULT_PORTS = [8081, 8082, 8083, 8084, 8085]


def find_free_port(ports):
    for port in ports:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError("No free port found for frontend server")


PORT = find_free_port(DEFAULT_PORTS)


class FrontendHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)


if __name__ == "__main__":
    with TCPServer(("127.0.0.1", PORT), FrontendHandler) as httpd:
        print(f"Serving frontend at http://127.0.0.1:{PORT}")
        httpd.serve_forever()
