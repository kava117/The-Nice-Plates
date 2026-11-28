#!/usr/bin/env python3
"""A local server for the checks (audit.py, shoot_seq.py, backup.py): http://127.0.0.1:8765
The talk itself needs no server; double-click index.html. This one takes many requests at once without
dropping any, which the stock `python3 -m http.server` sometimes does when a test browser asks for
sixty pictures together.
Usage, from the deck folder: python3 tools/serve.py"""
import http.server, os, socketserver
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; request_queue_size = 256; allow_reuse_address = True
Server(('127.0.0.1', 8765), Quiet).serve_forever()
