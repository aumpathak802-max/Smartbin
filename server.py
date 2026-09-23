#!/usr/bin/env python3
"""
Smart Bin - Localhost Web & API Server
Serves the website at http://localhost:8000
Provides local JSON storage persistence on localhost.
"""

import http.server
import socketserver
import json
import os
import sys
from urllib.parse import urlparse

PORT = 8000
DATA_FILE = os.path.join(os.path.dirname(__file__), "localhost_db.json")

# Ensure localhost_db.json exists
if not os.path.exists(DATA_FILE):
    initial_db = {
        "user": {
            "name": "Aarav Sharma",
            "points": 85,
            "itemsRecycled": 11,
            "co2SavedKg": 4.6
        },
        "history": [],
        "vouchers": []
    }
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(initial_db, f, indent=2)

class SmartBinLocalhostHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Enable CORS for local testing
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/status":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            response = {
                "status": "ONLINE",
                "server": "Smart Bin Localhost Server",
                "rules": {
                    "plastic": "5 reco points / bottle",
                    "tin": "10 reco points / tin",
                    "paper": "10 reco points / 100 gm"
                },
                "currency": "INR (₹)",
                "storage": "Localhost persistent"
            }
            self.wfile.write(json.dumps(response).encode("utf-8"))
            return

        if parsed.path == "/api/db":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            try:
                with open(DATA_FILE, "r", encoding="utf-8") as f:
                    data = f.read()
                self.wfile.write(data.encode("utf-8"))
            except Exception as e:
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/record_disposal":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length).decode("utf-8")
            try:
                record = json.loads(body)
                with open(DATA_FILE, "r+", encoding="utf-8") as f:
                    db = json.load(f)
                    db.setdefault("history", []).insert(0, record)
                    # Update points
                    db.setdefault("user", {})["points"] = db.get("user", {}).get("points", 85) + record.get("points", 5)
                    f.seek(0)
                    json.dump(db, f, indent=2)
                    f.truncate()

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, "message": "Saved to localhost_db.json"}).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode("utf-8"))
            return

        self.send_response(404)
        self.end_headers()

def run_server():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), SmartBinLocalhostHandler) as httpd:
        print("=" * 60)
        print("🌱 SMART BIN — LOCALHOST SERVER RUNNING")
        print(f"👉 Open in your web browser: http://localhost:{PORT}")
        print("=" * 60)
        print("• Rules: Plastic = 5 reco pts | Tin = 10 reco pts | Paper = 10 reco pts/100gm")
        print("• Currency: Prices in INR (₹) only")
        print("• Storage: Data stored on Localhost (Browser localStorage + localhost_db.json)")
        print("• Press Ctrl+C to stop the server anytime.")
        print("=" * 60)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down Smart Bin localhost server.")
            httpd.shutdown()

if __name__ == "__main__":
    run_server()
