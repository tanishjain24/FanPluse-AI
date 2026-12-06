import React, { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
let fan = localStorage.getItem('fanpulse-id');
if (!fan) {
  fan = crypto.randomUUID();
  localStorage.setItem('fanpulse-id', fan);
}

async function api(path, body) {
  const response = await fetch(
    API + path,
    body === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Request failed');
  return data;
}

const overs = balls => `${Math.floor(balls / 6)}.${balls % 6}`;
const status = match => match.finished
  ? match.runs >= match.target
    ? `${match.team1} wins`
    : match.runs === match.target - 1
      ? 'Tie'
      : `${match.team2} wins`
  : `${match.target - match.runs} needed from ${120 - match.balls} balls`;
const stats = player => [
  player.runs !== undefined
    ? `${player.runs}${player.balls_faced !== undefined ? ` (${player.balls_faced})` : ''}`
    : null,
  player.wickets !== undefined
    ? `${player.wickets}/${player.runs_conceded}${player.balls_bowled !== undefined ? ` · ${overs(player.balls_bowled)} ov` : ''}`
    : null,
].filter(Boolean).join(' · ');
const textItems = value => Array.isArray(value)
  ? value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim())
  : [];

function legacyReasons(reason) {
  return typeof reason === 'string'
    ? (reason.match(/[^.!?]+[.!?]?/g) || [reason]).map(text => text.trim()).filter(Boolean).slice(0, 3)
    : [];
}

function topRecordedPlayers(players) {
  const withStats = players.filter(player => stats(player));
  const leadingScorers = withStats
    .filter(player => player.runs !== undefined)
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 2);
  const leadingBowlers = withStats
    .filter(player => player.wickets !== undefined)
    .sort((a, b) => b.wickets - a.wickets)
    .slice(0, 2);
  return [...new Map([...leadingScorers, ...leadingBowlers]
    .map(player => [player.player_id, player])).values()];
}

function RecommendationCard({ title, icon, tone, recommendation, match, fallbackReason, onView }) {
  const reasons = textItems(recommendation?.reasons);
  const bullets = reasons.length ? reasons : legacyReasons(fallbackReason);
  return (
    <article className={`recommendation-card ${tone}`}>
      <div className="recommendation-heading">
        <span className="card-icon" aria-hidden="true">{icon}</span>
        <div>
          <div className="eyebrow">{title}</div>
          {match
            ? <h3>{match.team1} <span>vs</span> {match.team2}</h3>
            : <h3>Waiting for a match</h3>}
        </div>
      </div>
      {match && typeof match.excitement === 'number' && (
        <div className="recommendation-score">
          <div className="score">
            <span>Excitement</span>
            <b>{match.excitement}/100</b>
          </div>
          <div className="track" aria-label={`Excitement ${match.excitement} out of 100`}>
            <i style={{ width: `${Math.max(0, Math.min(100, match.excitement))}%` }} />
          </div>
        </div>
      )}
      {bullets.length > 0
        ? <ul className="reason-list">{bullets.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
        : <p className="muted">{match ? 'Ask AI for a concise match recommendation.' : 'No active recommendation is available.'}</p>}
      {match && <button className="view-match" onClick={() => onView(match)}>View Match <span aria-hidden="true">→</span></button>}
    </article>
  );
}

function LoadingState({ label }) {
  return (
    <div className="ai-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <div>
        <strong>{label}</strong>
        <div className="loading-lines"><i /><i /></div>
      </div>
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState(0);
  const [matches, setMatches] = useState([]);
  const [page, setPage] = useState('home');
  const [id, setId] = useState(null);
  const [team, setTeam] = useState('');
  const [votes, setVotes] = useState({});
  const [result, setResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [busy, setBusy] = useState(false);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMatches([]);
    setRecommendations(null);
    setError('');
    api(`/matches?stage=${stage}`).then(setMatches).catch(e => setError(e.message));
  }, [stage]);

  const match = matches.find(item => item.id === id);
  const best = [...matches].filter(item => !item.finished)
    .sort((a, b) => b.excitement - a.excitement)[0];
  const context = { match_id: id, stage };

  function go(nextPage) {
    setPage(nextPage);
    setError('');
    window.scrollTo(0, 0);
  }

  function openMatch(item) {
    setId(item.id);
    setTeam(item.short1);
    setVotes({});
    setSummary(null);
    setResult(null);
    go('match');
  }

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function askForRecommendations() {
    setRecommendLoading(true);
    await run(async () => setRecommendations(await api('/recommend', { stage })));
    setRecommendLoading(false);
  }

  async function generateSummary() {
    setSummaryLoading(true);
    await run(async () => setSummary(await api('/summary', context)));
    setSummaryLoading(false);
  }

  const structuredRecommendations = recommendations?.recommendations;
  const orderedMatches = [...matches].filter(item => !item.finished)
    .sort((a, b) => b.excitement - a.excitement);
  const legacyMatchSwitch = recommendations?.reason && !structuredRecommendations
    ? {
      watch_right_now: orderedMatches[0] && { match_id: orderedMatches[0].id },
      keep_an_eye_on: orderedMatches[1] && { match_id: orderedMatches[1].id },
    }
    : null;
  const watchNow = structuredRecommendations?.watch_right_now || legacyMatchSwitch?.watch_right_now;
  const keepEyeOn = structuredRecommendations?.keep_an_eye_on || legacyMatchSwitch?.keep_an_eye_on;
  const watchMatch = matches.find(item => item.id === watchNow?.match_id);
  const upcomingMatch = matches.find(item => item.id === keepEyeOn?.match_id);
  const summarySituation = summary?.situation || summary?.summary || '';
  const summaryBattles = textItems(summary?.tactical_battles || summary?.battles);
  const nextThingsToWatch = textItems(summary?.what_to_watch_next);
  const aiPerformers = Array.isArray(summary?.key_performers)
    ? summary.key_performers.map(item => {
      if (!item || typeof item !== 'object') return null;
      const player = match?.players.find(candidate => String(candidate.player_id) === String(item.player_id));
      return player ? { player, reason: typeof item.reason === 'string' ? item.reason : '' } : null;
    }).filter(Boolean)
    : [];
  const recordedPerformers = aiPerformers.length
    ? aiPerformers
    : (match ? topRecordedPlayers(match.players).map(player => ({ player, reason: '' })) : []);

  return (
    <>
      <header>
        <button className="brand" disabled={busy} onClick={() => go('home')}>ϟ FanPulse<span>AI</span></button>
        <span className="demo">SIMULATED MATCH CENTRE</span>
      </header>
      <main>
        {error && <div className="error" role="alert">{error}</div>}
        {page === 'home' && (
          <>
            <section className="intro">
              <div className="eyebrow">THE SMARTER MATCHDAY</div>
              <h1>Find your next <em>thriller.</em></h1>
              <p>Seven matches. One smarter way to follow the action.</p>
            </section>
            <section className="toolbar">
              <div><strong>Match replay</strong><small>Stage {stage + 1} of 5 · fictional fixtures</small></div>
              <div className="controls">
                <button disabled={busy || stage === 0} onClick={() => setStage(0)}>Reset</button>
                <button className="primary" disabled={busy || stage === 4} onClick={() => setStage(stage + 1)}>Next event →</button>
              </div>
            </section>
            <section className="matchswitch-section">
              <div className="section-title">
                <div><div className="eyebrow">MATCHDAY SCOUT</div><h2>MatchSwitch AI</h2></div>
                <button className="primary" disabled={busy || !matches.length} onClick={askForRecommendations}>
                  {recommendLoading ? 'Thinking…' : 'Ask AI'}
                </button>
              </div>
              {recommendations?.reason === 'All matches completed.'
                ? <div className="recommendation-empty">All matches in this stage are complete.</div>
                : (
                    <div className="recommendation-grid">
                      {recommendLoading && <LoadingState label="Finding the best matchups…" />}
                      <RecommendationCard
                        title="Watch Right Now"
                        icon="◉"
                        tone="current"
                        recommendation={recommendLoading ? null : watchNow}
                        match={recommendLoading ? null : watchMatch}
                        fallbackReason={recommendations?.reason}
                        onView={openMatch}
                      />
                      <RecommendationCard
                        title="Keep an Eye On"
                        icon="✦"
                        tone="upcoming"
                        recommendation={recommendLoading ? null : keepEyeOn}
                        match={recommendLoading ? null : upcomingMatch}
                        fallbackReason={recommendations?.reason}
                        onView={openMatch}
                      />
                    </div>
                  )}
            </section>
            <div className="matches">
              {matches.map(item => (
                <button className="match" disabled={busy} key={item.id} onClick={() => openMatch(item)}>
                  <div className="matchtop"><span>{item.league} · T20</span>{best?.id === item.id && <b>TOP PICK</b>}</div>
                  <h3>{item.short1} vs {item.short2}</h3>
                  <strong>{item.short1} {item.runs}/{item.wickets}</strong>
                  <small>{overs(item.balls)} overs · Target {item.target}</small>
                  <p>{status(item)}</p>
                  <div className="score"><span>{item.finished ? 'Completed' : 'Excitement'}</span><b>{item.finished ? '—' : item.excitement}</b></div>
                  <div className="track"><i style={{ width: `${item.excitement}%` }} /></div>
                  <p>View match →</p>
                </button>
              ))}
            </div>
          </>
        )}

        {page === 'match' && match && (
          <>
            <button disabled={busy} onClick={() => go('home')}>← Match centre</button>
            <section className="intro">
              <div className="eyebrow">{match.league} · {match.finished ? 'COMPLETED' : 'REPLAY IN PROGRESS'}</div>
              <h1>{match.team1} <em>vs</em> {match.team2}</h1>
              <h2>{match.short1} {match.runs}/{match.wickets} · {overs(match.balls)} overs</h2>
              <p>{status(match)} · Target {match.target}</p>
            </section>

            <section className="intelligence-panel">
              <div className="section-title intelligence-title">
                <div><div className="eyebrow">AI-POWERED MATCHDAY READ</div><h2>AI Match Intelligence</h2></div>
                <button className="primary" disabled={busy} onClick={generateSummary}>
                  {summaryLoading ? 'Analyzing…' : 'Generate insight'}
                </button>
              </div>
              {match.finished
                ? (
                  <div className="match-stat-grid completed-stats">
                    <div className="match-stat"><span>Match Result</span><strong>{status(match)}</strong></div>
                    <div className="match-stat"><span>Final Recorded Score</span><strong>{match.short1} {match.runs}/{match.wickets}</strong><small>{overs(match.balls)} overs · Target {match.target}</small></div>
                  </div>
                )
                : (
                  <div className="match-stat-grid">
                    <div className="match-stat"><span>Runs Needed</span><strong>{Math.max(0, match.target - match.runs)}</strong></div>
                    <div className="match-stat"><span>Balls Remaining</span><strong>{Math.max(0, 120 - match.balls)}</strong></div>
                    <div className="match-stat"><span>Required Run Rate</span><strong>{120 - match.balls > 0 ? ((Math.max(0, match.target - match.runs) * 6) / (120 - match.balls)).toFixed(2) : '—'}</strong><small>runs per over</small></div>
                  </div>
                )}
              {summaryLoading
                ? <LoadingState label="Gemini is analyzing this match…" />
                : (
                  <>
                    <div className="intelligence-grid">
                      <section className="intelligence-card situation-card">
                        <h3><span aria-hidden="true">◉</span> Match Situation</h3>
                        {summarySituation
                          ? <p>{summarySituation}</p>
                          : <p className="muted">Generate an insight to get a match-specific situation read.</p>}
                      </section>

                      <section className="intelligence-card">
                        <h3><span aria-hidden="true">✦</span> Key Performers</h3>
                        <small className="data-note">Player statistics come from this match snapshot.</small>
                        {recordedPerformers.length
                          ? <div className="performer-grid">{recordedPerformers.map(({ player, reason }) => (
                            <article className="performer-card" key={player.player_id}>
                              <strong>{player.name}</strong>
                              <small>{player.role}</small>
                              <p>{stats(player)}</p>
                              {reason && <p className="performer-reason">{reason}</p>}
                            </article>
                          ))}</div>
                          : <p className="muted">No player contributions have been recorded yet.</p>}
                      </section>

                      <section className="intelligence-card">
                        <h3><span aria-hidden="true">⚔</span> Tactical Battles</h3>
                        {summaryBattles.length
                          ? <ul className="intelligence-list">{summaryBattles.map((battle, index) => <li key={index}>{battle}</li>)}</ul>
                          : <p className="muted">No tactical matchup notes returned yet. Any matchup is hypothetical, not a historical head-to-head.</p>}
                      </section>

                      <section className="intelligence-card">
                        <h3><span aria-hidden="true">↗</span> What to Watch Next</h3>
                        {nextThingsToWatch.length
                          ? <ul className="intelligence-list">{nextThingsToWatch.map((item, index) => <li key={index}>{item}</li>)}</ul>
                          : <p className="muted">{summary ? 'Gemini did not return an additional next-step note.' : 'Generate an insight for the next key moments to watch.'}</p>}
                      </section>
                    </div>
                    <small className="historical-note">Historical head-to-head records are not included.</small>
                  </>
                )}
            </section>

            <div className="section-title"><h2>Rate the Playing XI</h2><span>{Object.keys(votes).length} rated · optional votes</span></div>
            <div className="controls">{[match.short1, match.short2].map(item => (
              <button key={item} className={team === item ? 'primary' : ''} onClick={() => setTeam(item)} disabled={busy}>{item} · 11 players</button>
            ))}</div>
            <div className="players">{match.players.filter(player => player.team === team).map(player => (
              <div className="player" key={player.player_id}>
                <div className="playerhead">
                  <div className="avatar">{player.name.split(' ').map(name => name[0]).join('')}</div>
                  <div><strong>{player.name}</strong><small>{player.role}</small></div>
                </div>
                <p>{stats(player) || 'No recorded contribution yet'}</p>
                {stats(player) && (
                  <select
                    aria-label={`Rate ${player.name}`}
                    disabled={busy}
                    value={votes[player.player_id] ?? ''}
                    onChange={event => {
                      const nextVotes = { ...votes };
                      if (event.target.value === '') delete nextVotes[player.player_id];
                      else nextVotes[player.player_id] = Number(event.target.value);
                      setVotes(nextVotes);
                    }}
                  >
                    <option value="">Skip / rate player</option>
                    {Array.from({ length: 21 }, (_, index) => <option key={index} value={index / 2}>{index / 2}/10</option>)}
                  </select>
                )}
              </div>
            ))}</div>
            <button
              className="primary compare"
              disabled={busy || !Object.keys(votes).length}
              onClick={() => run(async () => {
                setResult(await api('/analyze', { ...context, fan_id: fan, ratings: votes }));
                go('results');
              })}
            >
              {busy ? 'Generating AI analysis…' : 'Submit ratings & reveal AI →'}
            </button>
          </>
        )}

        {page === 'results' && result && match && (
          <>
            <button onClick={() => go('match')}>← Match details</button>
            <section className="intro">
              <div className="eyebrow">FAN VS AI</div>
              <h1>Beyond the <em>scoreboard.</em></h1>
              <p>{match.team1} vs {match.team2} · {match.finished ? 'Final performance' : 'Performance so far'}</p>
            </section>
            <div className="hero">
              <div className="eyebrow">POTENTIAL UNSUNG HERO</div>
              <h2>{result.hero?.name || 'No standout gap yet'}</h2>
              {result.hero && <p>+{result.hero.gap} recognition gap · {result.hero.reason}</p>}
              <small>AI opinion, not ground truth. Small vote counts are not representative.</small>
            </div>
            {[match.short1, match.short2].map(item => (
              <section key={item}>
                <h2>{item} · Playing XI</h2>
                {result.players.filter(player => player.team === item).map(player => (
                  <div className="result" key={player.player_id}>
                    <strong>{player.name}</strong>
                    <small>{player.votes} browser vote(s) · {stats(player) || 'No contribution data'}</small>
                    <div className="ratinggrid">
                      {[['You', player.personal], ['Community', player.fan_average], ['AI current', player.ai_rating], ...(!match.finished ? [['AI final forecast', player.predicted_rating]] : [])]
                        .map(([label, value]) => <div key={label}><small>{label}</small><b>{value ?? '—'}</b></div>)}
                    </div>
                    <p>{player.reason || 'Insufficient data for AI rating.'}</p>
                  </div>
                ))}
              </section>
            ))}
            <button className="primary" onClick={() => go('home')}>Back to match centre</button>
          </>
        )}
      </main>
      <footer>FanPulse AI · Fictional match snapshots, not a live feed · AI forecasts are estimates.</footer>
    </>
  );
}
