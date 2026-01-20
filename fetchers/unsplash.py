import os
import requests
from typing import Dict, Any

UNSPLASH_ACCESS_KEY = os.getenv("UNSPLASH_ACCESS_KEY", "REPLACE_WITH_UNSPLASH_KEY")
UNSPLASH_API_BASE = "https://api.unsplash.com"

HEADERS = {"Authorization": f"Client-ID {UNSPLASH_ACCESS_KEY}"}

def search_photos(query: str, per_page: int = 5, page: int = 1) -> Dict[str, Any]:
    """Return the JSON response from Unsplash search/photos endpoint."""
    url = f"{UNSPLASH_API_BASE}/search/photos"
    params = {"query": query, "per_page": per_page, "page": page}
    resp = requests.get(url, headers=HEADERS, params=params, timeout=15)
    resp.raise_for_status()
    return resp.json()

def download_media(url: str, dest_path: str) -> str:
    """Stream-download a media URL to dest_path. Returns the final path."""
    resp = requests.get(url, stream=True, timeout=30)
    resp.raise_for_status()
    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    with open(dest_path, "wb") as f:
        for chunk in resp.iter_content(chunk_size=8192):
            if chunk:
                f.write(chunk)
    return dest_path
