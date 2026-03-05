#!/usr/bin/env python3
"""Generate and upload Quest Log character portraits via Gemini + Supabase."""

import base64
import os
import time
from typing import Dict

import requests

GENDERS = ["male", "female"]
CLASSES = ["swordsman", "archer", "acolyte", "thief", "merchant", "mage", "assassin", "paladin", "bard"]
MAX_RETRIES = 3


def level_name(level: int) -> str:
    if level <= 5:
        return "Novice"
    if level <= 10:
        return "Apprentice"
    if level <= 20:
        return "Scout"
    if level <= 30:
        return "Hunter"
    if level <= 40:
        return "Knight"
    if level <= 50:
        return "Champion"
    if level <= 60:
        return "Warlord"
    if level <= 70:
        return "Elite"
    if level <= 80:
        return "Veteran"
    if level <= 90:
        return "Legendary"
    if level <= 99:
        return "S-Rank"
    return "Transcendent"


def require_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"Missing required env var: {name}")
    return value


def storage_exists(base_url: str, service_key: str, bucket: str, path: str) -> bool:
    url = f"{base_url}/storage/v1/object/info/public/{bucket}/{path}"
    headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}
    response = requests.get(url, headers=headers, timeout=30)
    return response.status_code == 200


def _extract_image_bytes(data: Dict) -> bytes:
    predictions = data.get("predictions", [])
    if not predictions:
        raise RuntimeError(f"Gemini returned no predictions: {data}")
    image_b64 = predictions[0].get("bytesBase64Encoded")
    if not image_b64:
        raise RuntimeError(f"Gemini response missing bytesBase64Encoded: {data}")
    return base64.b64decode(image_b64)


def generate_with_gemini(api_key: str, prompt: str) -> bytes:
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"imagen-3.0-generate-001:predict?key={api_key}"
    )
    payload: Dict = {
        "instances": [{"prompt": prompt}],
        "parameters": {"sampleCount": 1, "aspectRatio": "1:1"},
    }

    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = requests.post(url, json=payload, timeout=90)
            response.raise_for_status()
            return _extract_image_bytes(response.json())
        except Exception as exc:
            last_error = exc
            if attempt < MAX_RETRIES:
                time.sleep(attempt)

    raise RuntimeError(f"Gemini generation failed after {MAX_RETRIES} attempts") from last_error


def upload_image(base_url: str, service_key: str, bucket: str, path: str, content: bytes) -> None:
    url = f"{base_url}/storage/v1/object/{bucket}/{path}"
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "image/png",
        "x-upsert": "false",
    }
    response = requests.post(url, headers=headers, data=content, timeout=60)
    response.raise_for_status()


def main() -> None:
    gemini_api_key = require_env("GEMINI_API_KEY")
    supabase_url = require_env("SUPABASE_URL").rstrip("/")
    supabase_service_key = require_env("SUPABASE_SERVICE_KEY")
    bucket = "character-portraits"

    for gender in GENDERS:
        for class_name in CLASSES:
            for level in range(1, 101):
                path = f"{gender}/{class_name}/{level}.png"
                if storage_exists(supabase_url, supabase_service_key, bucket, path):
                    print(f"SKIP {path}")
                    continue

                prompt = (
                    f"RPG character portrait, {gender} {class_name}, level {level} "
                    f"({level_name(level)}), dark fantasy style, Ragnarok Online inspired, "
                    "detailed illustration, transparent or dark background, square format"
                )

                try:
                    print(f"GEN  {path}")
                    image_bytes = generate_with_gemini(gemini_api_key, prompt)
                    upload_image(supabase_url, supabase_service_key, bucket, path, image_bytes)
                    print(f"UP   {path}")
                except Exception as exc:
                    print(f"ERR  {path}: {exc}")

                time.sleep(1)


if __name__ == "__main__":
    main()
