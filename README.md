# FanPulse AI V2
Existing Flask / React / MySQL project, expanded to seven fictional T20 fixtures and 154 squad slots. No live feed or verified historical matchup statistics. AI tactical matchups are hypothetical. All snapshots are synthetic, not official scorecards.

## Upgrade existing installation (Windows)
1. Stop both terminals (Ctrl+C). Back up the old project. Extract this ZIP into a new folder. Copy your old backend/.env and frontend/.env into the corresponding new folders. Never share these files.
2. Open upgrade_v2.sql in MySQL Workbench and execute the entire script. It adds new player IDs and a separate analysis cache; old records are preserved. For a fresh database execute database.sql instead.
3. In backend: `python -m pip install -r requirements.txt`, then `python app.py`.
4. In frontend: `npm install`, then `npm run dev`. Open the Vite URL. If frontend port differs from 5173, adjust FRONTEND_ORIGIN in backend/.env.
5. Ask MatchSwitch AI for two match recommendations, open a match, and generate AI Match Intelligence. Ongoing chases show runs needed, balls remaining, and required run rate; player cards use only recorded snapshot statistics. Rate at least one eligible player and submit. Switch teams to see all 22. Return home and advance replay to stage 5 to test final ratings.

## Files
App.jsx uses React state for three distinct views (no router dependency). app.py contains endpoints, excitement calculation, validation, rating storage and comparison. database.py connects using mysql.connector and parameterized queries. ai_service.py calls Gemini via requests. matches.json contains synthetic snapshots. analysis_v2 caches Gemini results per match and stage. Predictions are LLM estimates, not trained model outputs. Browser IDs are anonymous and not secure authentication.

## Deployment
Same as V1: deploy frontend on Vercel (root frontend, build npm run build, output dist), backend on Render (root backend, pip install -r requirements.txt, start gunicorn app:app), configure backend environment variables and hosted MySQL with schema, set VITE_API_URL to backend URL and FRONTEND_ORIGIN to frontend URL. Verify free tiers and model quota before submission. No keys included.

Historical data extension: https://cricsheet.org/downloads/ provides ball-by-ball archives; no historical records were imported in this release. Do not present fictional data as actual records.
