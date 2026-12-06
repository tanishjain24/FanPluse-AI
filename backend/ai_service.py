import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()

def ask_gemini(prompt):
    key = os.getenv('GEMINI_API_KEY')
    if not key:
        raise RuntimeError('Set GEMINI_API_KEY in backend/.env')
    model = os.getenv('GEMINI_MODEL', 'gemini-3.5-flash-lite')
    response = requests.post(
        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
        headers={'x-goog-api-key': key},
        json={'contents': [{'parts': [{'text': prompt}]}],
              'generationConfig': {'responseMimeType': 'application/json'}}, timeout=45)
    response.raise_for_status()
    return json.loads(response.json()['candidates'][0]['content']['parts'][0]['text'])

def rate_players(match):
    prompt = '''Rate each listed cricket player's performance so far from 0 to 10.
Use only the supplied simulated match statistics, consider role, strike rate, economy,
and match context. Do not invent events or claim certainty. Use a consistent scale:
5 average, 8 very good, 10 exceptional. Return JSON object with ratings array,
each item containing player_id, ai_rating (number), reason (one short sentence).
Do not omit any player. Match data: ''' + json.dumps(match)
    return ask_gemini(prompt)['ratings']
