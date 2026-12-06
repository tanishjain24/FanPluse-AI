import json, os, math
from pathlib import Path
from flask import Flask, jsonify, request
from flask_cors import CORS
from database import query
from ai_service import ask_gemini
app = Flask(__name__)
CORS(app, origins=os.getenv('FRONTEND_ORIGIN','http://localhost:5173').split(','))
MATCHES=json.loads(Path(__file__).with_name('matches.json').read_text())
def get_match(mid,stage):
    for m in MATCHES:
        if m['id']==mid and type(stage)==int and 0<=stage<5:
            state=m['stages'][stage]
            remaining=120-state['balls']; needed=max(0,state['target']-state['runs'])
            finished=not remaining or not needed or state['wickets']==10
            score=0 if finished else round(100*(.65*max(0,1-abs(needed*6/remaining-9)/12)+.35*state['balls']/120))
            return {**{k:v for k,v in m.items() if k!='stages'},**state,'finished':finished,'excitement':score}
def payload(): return request.get_json(silent=True) or {}
@app.get('/health')
def health(): return jsonify(status='ok')
@app.get('/matches')
def matches():
    stage=request.args.get('stage',0,type=int)
    if not 0<=stage<5: return jsonify(error='Invalid stage'),400
    return jsonify([get_match(m['id'],stage) for m in MATCHES])
@app.post('/recommend')
def recommend():
    stage=payload().get('stage',0)
    if type(stage)!=int or not 0<=stage<5: return jsonify(error='Invalid stage'),400
    matches=[get_match(m['id'],stage) for m in MATCHES]
    matches=[m for m in matches if m and not m['finished']]
    if not matches: return jsonify(reason='All matches completed.',recommendations=None)
    match_data=[{k:v for k,v in m.items() if k!='players'} for m in matches]
    result=ask_gemini(
        'Use only these fictional T20 snapshots. Recommend one match to watch right now '
        'and a different match to keep an eye on as a potential upcoming thriller. '
        'Return JSON with watch_right_now and keep_an_eye_on objects, each containing '
        'match_id (copied from the input) and reasons (an array of up to three short '
        'bullet-worthy strings). Do not invent statistics or outcomes. '
        +json.dumps(match_data)
    )
    by_id={str(m['id']):m for m in matches}
    structured=isinstance(result,dict) and (
        'watch_right_now' in result or 'keep_an_eye_on' in result
    )
    if structured:
        def recommendation(key):
            item=result.get(key)
            if not isinstance(item,dict):
                raise ValueError('AI returned an incomplete recommendation; retry')
            match=by_id.get(str(item.get('match_id')))
            reasons=item.get('reasons')
            if not match or not isinstance(reasons,list) or not reasons or any(
                not isinstance(text,str) or not text.strip() for text in reasons
            ):
                raise ValueError('AI returned an invalid recommendation; retry')
            return {
                'match_id':match['id'],
                'excitement':match['excitement'],
                'reasons':[text.strip() for text in reasons[:3]],
            }
        now=recommendation('watch_right_now')
        later=recommendation('keep_an_eye_on')
        if now['match_id']==later['match_id']:
            raise ValueError('AI recommended the same match twice; retry')
        recommendations={'watch_right_now':now,'keep_an_eye_on':later}
        reason=' '.join(now['reasons']+later['reasons'])
    else:
        if isinstance(result,dict) and isinstance(result.get('reason'),str):
            reason=result['reason']
        elif isinstance(result,list):
            reasons=[item['reason'] for item in result if isinstance(item,dict) and isinstance(item.get('reason'),str)]
            if not reasons: raise ValueError('AI returned no recommendation reasons; retry')
            reason=' '.join(reasons)
        else:
            raise ValueError('AI returned an invalid recommendation; retry')
        ordered=sorted(matches,key=lambda m:m['excitement'],reverse=True)
        def legacy_recommendation(match, text):
            return {
                'match_id':match['id'],
                'excitement':match['excitement'],
                'reasons':[text.strip()],
            }
        recommendations={
            'watch_right_now':legacy_recommendation(ordered[0],reason),
            'keep_an_eye_on':legacy_recommendation(ordered[1],reason)
                if len(ordered)>1 else None,
        }
    return jsonify(reason=reason,recommendations=recommendations)
@app.post('/summary')
def summary():
    d=payload(); m=get_match(d.get('match_id'),d.get('stage'))
    if not m: return jsonify(error='Invalid match'),400
    return jsonify(ask_gemini(
        'Analyze this fictional match using only supplied current statistics. Do not invent '
        'historical head-to-head records, player statistics, or claim players actually faced '
        'each other. Return JSON with situation (short string), key_performers (array of '
        'objects containing player_id copied from the input and a short reason), '
        'tactical_battles (array of short hypothetical batter-versus-bowler strings), and '
        'what_to_watch_next (array of short strings). Do not include made-up numbers. '
        +json.dumps(m)
    ))
@app.post('/analyze')
def analyze():
    d=payload(); stage=d.get('stage'); m=get_match(d.get('match_id'),stage); votes=d.get('ratings'); fan=d.get('fan_id')
    if not m or not isinstance(votes,dict) or not isinstance(fan,str) or not 1<=len(fan)<=64: return jsonify(error='Invalid request'),400
    eligible={str(p['player_id']) for p in m['players'] if 'runs' in p or 'wickets' in p}
    if not votes or not set(votes)<=eligible or any(type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<=10 for v in votes.values()): return jsonify(error='Rate at least one eligible player from 0 to 10'),400
    for pid,v in votes.items():
        query('INSERT INTO fan_ratings (player_id,fan_id,match_stage,rating) VALUES (%s,%s,%s,%s) ON DUPLICATE KEY UPDATE rating=%s',(int(pid),fan,stage,v,v),True)
    cached=query('SELECT payload FROM analysis_v2 WHERE match_id=%s AND match_stage=%s',(m['id'],stage))
    if cached: ratings=json.loads(cached[0]['payload'])
    else:
        ratings=ask_gemini('Rate every eligible player (has runs or wickets fields) using only supplied fictional stats. Return JSON object ratings array with player_id integer, ai_rating 0-10, predicted_rating 0-10 (null if completed), reason short string. 5 average, 8 excellent. Prediction is uncertain, not trained ML. No ratings for players without stats. '+json.dumps(m))['ratings']
        if len(ratings)!=len(eligible) or {str(r['player_id']) for r in ratings}!=eligible: raise ValueError('AI omitted players; retry')
        for r in ratings:
            for k in ['ai_rating']+([] if m['finished'] else ['predicted_rating']):
                if type(r[k]) not in (int,float) or not 0<=r[k]<=10: raise ValueError('Invalid rating')
            if not isinstance(r['reason'],str): raise ValueError('Invalid reason')
            if m['finished']: r['predicted_rating']=None
        query('INSERT IGNORE INTO analysis_v2 VALUES (%s,%s,%s)',(m['id'],stage,json.dumps(ratings)),True)
    averages=query('SELECT player_id, AVG(rating) AS average, COUNT(*) AS votes FROM fan_ratings WHERE match_stage=%s GROUP BY player_id',(stage,))
    rows=[]
    for p in m['players']:
        r=next((r for r in ratings if r['player_id']==p['player_id']),{}); a=next((a for a in averages if a['player_id']==p['player_id']),{})
        avg=round(float(a['average']),1) if a else None; ai=r.get('ai_rating'); gap=round(ai-avg,1) if ai is not None and avg is not None else None
        rows.append({**p,**r,'fan_average':avg,'votes':a.get('votes',0),'personal':votes.get(str(p['player_id'])),'gap':gap})
    heroes=[r for r in rows if r['gap'] is not None and r['gap']>=1 and r['ai_rating']>=8]
    return jsonify(players=rows,hero=max(heroes,key=lambda r:r['gap']) if heroes else None)
@app.errorhandler(500)
def error(e): return jsonify(error='Request failed. Check backend logs, database and Gemini quota; retry.'),500
if __name__=='__main__': app.run(port=int(os.getenv('PORT',5000)))
