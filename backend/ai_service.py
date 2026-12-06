import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()


def ask_gemini(prompt):
    key = os.getenv("GEMINI_API_KEY")

    if not key:
        raise RuntimeError("GEMINI_API_KEY is missing")

    model = os.getenv(
        "GEMINI_MODEL",
        "gemini-3.5-flash-lite"
    ).strip()

    url = (
        "https://generativelanguage.googleapis.com/"
        f"v1beta/models/{model}:generateContent"
    )

    prompt += (
        "\n\nReturn only valid JSON. "
        "Do not include markdown, code fences "
        "or additional explanations."
    )

    response = requests.post(
        url,
        headers={
            "x-goog-api-key": key.strip(),
            "Content-Type": "application/json"
        },
        json={
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ]
        },
        timeout=45
    )

    if not response.ok:
        print(
            "Gemini Status:", response.status_code,
            flush=True
        )
        print(
            "Gemini Error:", response.text,
            flush=True
        )
        response.raise_for_status()

    data = response.json()

    try:
        parts = data["candidates"][0]["content"]["parts"]

        text = "".join(
            part.get("text", "")
            for part in parts
            if not part.get("thought", False)
        ).strip()

    except (KeyError, IndexError, TypeError) as e:
        raise RuntimeError(
            "Gemini returned an unexpected response"
        ) from e

    # Remove markdown code fences if present
    if text.startswith("```"):
        text = text.split("\n", 1)[-1]

        if text.endswith("```"):
            text = text[:-3]

    text = text.strip()

    try:
        return json.loads(text)

    except json.JSONDecodeError as e:
        print("Gemini returned invalid JSON", flush=True)
        raise RuntimeError(
            "Gemini returned invalid JSON"
        ) from e


def rate_players(match):
    prompt = """
Rate each listed cricket player's performance so far
from 0 to 10.

Use only the supplied simulated match statistics.
Consider role, strike rate, economy and match context.

Do not invent events or claim certainty.

Use a consistent scale:
5 = average
8 = very good
10 = exceptional

Return a JSON object with a ratings array.

Each item must contain:
- player_id
- ai_rating (number)
- reason (one short sentence)

Do not omit any player.

Match data:
""" + json.dumps(match)

    return ask_gemini(prompt)["ratings"]