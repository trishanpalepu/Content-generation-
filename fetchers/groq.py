import os
import json
from typing import Dict, Any, List

import requests

GROQ_API_TOKEN = os.getenv("GROQ_API_TOKEN")


def call_groq_api(prompt: str) -> Dict[str, Any]:
    """
    Real Groq API call. Requires GROQ_API_TOKEN set in .env.

    The model must return a JSON string like:
    {
      "scenes": [
        {
          "index": 0,
          "text": "short narration sentence",
          "visual_keywords": "sunrise, mountains, calm",
          "duration_seconds": 4.0
        },
        ...
      ]
    }
    """
    if not GROQ_API_TOKEN:
        raise RuntimeError("GROQ_API_TOKEN missing — add it to .env")

    system_prompt = (
        "You are a scene breakdown AI.\n"
        "Given a short video idea, produce between 3 and 6 scenes.\n"
        "Each scene MUST be an object with these fields exactly: "
        "index (int), text (short narration sentence), visual_keywords (string), duration_seconds (float).\n"
        "Return ONLY a single JSON object like: {\"scenes\": [ ... ]} with no extra commentary.\n"
    )

    user_prompt = f"Create scenes for this idea: {prompt}"

    headers = {
        "Authorization": f"Bearer {GROQ_API_TOKEN}",
        "Content-Type": "application/json",
    }

    body = {
        "model": "llama3-70b-8192",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.35,
        "max_tokens": 512,
    }

    url = "https://api.groq.com/openai/v1/chat/completions"

    resp = requests.post(url, headers=headers, json=body, timeout=30)
    resp.raise_for_status()
    data = resp.json()

    # Extract assistant message content
    try:
        content = data["choices"][0]["message"]["content"]
    except Exception as e:
        raise RuntimeError(f"unexpected groq response shape: {e} -- raw: {data}")

    # DEBUG: show raw content once to see what model is sending
    print("[groq] Raw content from model:")
    print(content)

    # Model must return a JSON string
    try:
        parsed = json.loads(content)
    except json.JSONDecodeError as e:
        raise RuntimeError(
            f"failed to parse JSON from Groq response: {e}; content: {content}"
        )

    if "scenes" not in parsed:
        raise RuntimeError(f"Groq response missing 'scenes' key; content: {parsed}")

    return parsed


def build_scenes_from_prompt(prompt: str) -> List[Dict[str, Any]]:
    """
    Convenience wrapper:
    - Calls Groq
    - Normalizes scene fields
    - Ensures duration_seconds > 0
    """
    parsed = call_groq_api(prompt)
    raw_scenes = parsed.get("scenes", [])

    scenes: List[Dict[str, Any]] = []

    for idx, raw in enumerate(raw_scenes):
        text = str(raw.get("text", "")).strip()
        visual_keywords = str(raw.get("visual_keywords", "")).strip()

        # Default duration: 4.0 seconds if missing or invalid
        try:
            duration = float(raw.get("duration_seconds", 4.0))
            if duration <= 0:
                duration = 4.0
        except Exception:
            duration = 4.0

        scenes.append(
            {
                "index": int(raw.get("index", idx)),
                "text": text,
                "visual_keywords": visual_keywords,
                "duration_seconds": duration,
            }
        )

    # Debug: see what we're actually using downstream
    print("[groq] Scenes normalized:")
    for s in scenes:
        print("   ", s)

    return scenes


def build_narration_text(scenes: List[Dict[str, Any]]) -> str:
    """
    Combine scene texts into a single narration string.
    """
    lines = [s["text"].strip() for s in scenes if s.get("text", "").strip()]
    narration = " ".join(lines)
    print("[groq] Narration text built:")
    print("   ", narration)
    return narration
