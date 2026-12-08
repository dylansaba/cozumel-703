/* Cozumel 70.3 trainer. Vanilla JS, no dependencies. Data stays in localStorage on the phone. */
(function () {
  'use strict';
  const KEY = 'cozumel703.v1';
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const SPORT = { swim: 'Swim', bike: 'Bike', run: 'Run', lift: 'Lift', race: 'Race', rest: 'Rest' };

  const DEFAULT_LIFTS = {
    A: ['Pull-up 3 x 6 to 8', 'Close-grip lat pulldown 3 x 8', 'T-bar row 3 x 8 to 10', 'Rear delt cable fly 3 x 12', 'Hammer curl 3 x 12, then barbell curl 2 x 12', 'Ab cable crunch 3 x 15', 'Leg raise 3 x 10'],
    B: ['Bench press 3 x 8 to 10', 'Incline bench press 3 x 8 to 10', 'Military press 3 x 8 to 10', 'Pec deck 2 x 12 to 15', 'Overhead triceps extension 3 x 10', 'Straight-bar triceps pushdown 3 x 12'],
    C: ['Back squat or goblet squat 3 x 10', 'Romanian deadlift 3 x 10', 'Walking lunges 3 x 10 per leg', 'Hip thrust 3 x 12', 'Standing calf raise 3 x 15', 'Ab cable crunch 3 x 15', 'Leg raise 3 x 10', 'Plank circuit 3 rounds']
  };
  const GEAR = [
    ['Before Jan 4', [['g1', 'Goggles', '$40'], ['g2', 'Swim cap', '$10'], ['g3', 'Training suit', '$60'], ['g4', 'Pull buoy, kickboard and fins', '$50']]],
    ['Order by Feb 1', [['g5', 'Twitter T10 Pro bike (10 to 25 business days)', '$2,147'], ['g6', 'Cycling shorts and jersey (before rides pass 90 min)', '$100']]],
    ['When the bike arrives (March)', [['g7', 'Helmet', '$60'], ['g8', 'Cycling shoes and pedals', '$150'], ['g9', 'Bike fit and first service', '$100'], ['g10', 'Flat kit and bottles', '$80']]],
    ['April to May', [['g11', 'Sunglasses and cap', '$60'], ['g12', 'Sunscreen', '$40'], ['g13', 'Fuel (gels, electrolytes)', '$300'], ['g14', 'Running shoes, two pairs', '$250'], ['g15', 'GPS multisport watch (only if needed)', '$300']]],
    ['June', [['g16', 'Tri suit', '$90'], ['g17', 'Race belt and transition bag', '$50'], ['g18', 'Supertri Toronto entry', 'check price']]],
    ['July', [['g19', 'Bike travel case (used hard case is cheapest)', '$250'], ['g20', 'Flights and airline bike fee', '$665'], ['g21', 'Hotel', '$850'], ['g22', 'Travel insurance', '$60']]],
    ['When entry opens', [['g23', 'IRONMAN 70.3 Cozumel entry and foreign athlete licence', '$566'], ['g24', 'Georgina marathon entry', 'check price']]]
  ];

  const defaults = () => ({
    settings: {
      startDate: '2027-01-04', units: 'yd', pool: 25, reminder: '07:30', ntfyTopic: '', notify: false,
      paces: { easy: '5:10-5:40', long: '5:15-5:45', tempo: '4:25-4:35', brick: '5:20-5:50', marathon: '5:30-5:50', race70: '5:35-5:55' },
      lifts: JSON.parse(JSON.stringify(DEFAULT_LIFTS)), liftsV: 4
    },
    done: {}, busy: {}, checks: {}, results: {}, weekNotes: {}, ntfySent: {}
  });
  let S = load();
  function load() {
    const d = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw) {
        Object.assign(d, raw);
        d.settings = Object.assign(defaults().settings, raw.settings || {});
        d.settings.paces = Object.assign(defaults().settings.paces, (raw.settings || {}).paces || {});
        d.settings.lifts = Object.assign(defaults().settings.lifts, (raw.settings || {}).lifts || {});
        if (d.settings.liftsV !== 4) { d.settings.lifts = JSON.parse(JSON.stringify(DEFAULT_LIFTS)); d.settings.liftsV = 4; }
      }
    } catch (e) { /* ignore */ }
    return d;
  }
  let saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }, 150); }

  const ui = { tab: 'today', week: null, day: null, sheet: null, toast: '' };

  // ---------- helpers ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today0 = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const dateOf = (n, d) => addDays(parseISO(S.settings.startDate), (n - 1) * 7 + d);
  const fmtDate = d => `${DAYS[(d.getDay() + 6) % 7]} ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  const fmtH = h => (Math.round(h * 10) / 10).toFixed(1) + ' h';
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${pad(Math.round(m % 60))} min` : `${Math.round(m)} min`;
  const num = x => Number(x).toLocaleString('en-US');
  const unitName = () => S.settings.units === 'yd' ? 'yd' : 'm';
  const toUnit = m => S.settings.units === 'yd' ? Math.round(m * 1.0936 / 25) * 25 : m;
  const fmtSwim = m => `${num(toUnit(m))} ${unitName()}`;
  function paceMid(str) {
    const p = String(str).split(/[-–]/).map(x => { const [a, b] = x.trim().split(':').map(Number); return a * 60 + (b || 0); }).filter(x => !isNaN(x));
    return p.length ? p.reduce((a, b) => a + b, 0) / p.length / 60 : 5.5;
  }
  const P = k => S.settings.paces[k];

  function dayIndexToday() {
    const start = parseISO(S.settings.startDate);
    return Math.round((today0() - start) / 864e5);
  }
  function currentWeek() {
    const i = dayIndexToday();
    if (i < 0) return 1;
    return Math.min(37, Math.floor(i / 7) + 1);
  }

  // ---------- session text ----------
  function swimMain(session) {
    const total = toUnit(session.m);
    const main = total - 500;
    const kind = session.kind;
    const n = session.weekN;
    if (main < 200) return `Main set: ${Math.max(4, Math.round(Math.max(total - 300, 100) / 50))} x 50 ${unitName()} with 20 s rest`;
    if (n <= 2) return `Main set: ${Math.round(main / 50)} x 50 ${unitName()} drills with 20 s rest`;
    if (n <= 4) return `Main set: ${Math.round(main / 100)} x 100 ${unitName()} with 20 s rest`;
    if (n <= 16) return `Main set: ${Math.round(main / 200)} x 200 ${unitName()} with 25 s rest`;
    if (n <= 28) return main >= 1200 ? `Main set: ${Math.max(2, Math.round(main / 600))} x 600 ${unitName()} with 30 s rest` : `Main set: ${Math.round(main / 200)} x 200 ${unitName()} with 25 s rest`;
    if (n <= 35) return main >= 1500 ? `Main set: ${Math.max(2, Math.round(main / 1000))} x 1,000 ${unitName()} with 45 s rest` : `Main set: ${Math.round(main / 400)} x 400 ${unitName()} with 30 s rest`;
    return `Main set: ${Math.round(main / 200)} x 200 ${unitName()}, last two at race pace`;
  }
  const drill = 'Warm-up 200, then 4 x 50 drill (rotate side kick, catch-up, fingertip drag, breathing every 3 strokes). Cool-down 100 easy.';

  function describe(s) {
    const u = unitName();
    const lengths = m => `${Math.round(toUnit(m) / S.settings.pool)} lengths`;
    switch (s.sport) {
      case 'swim': {
        const base = { title: 'Swim', dist: s.m, tag: 'Swim' };
        if (s.kind === 'test') {
          const tm = s.testM;
          return Object.assign(base, { title: `Swim test: ${num(tm)} m non-stop`, tag: 'Swim test', detail: `Warm-up 200, 4 x 50 drill, then ${fmtSwim(tm)} non-stop at an easy pace, cool-down 100. Write down your time. If you stop, repeat this week's swims before moving on.`, dist: s.m, effort: 'Easy, steady breathing' });
        }
        if (s.kind === 'ow') {
          const ns = s.nonstopM ? ` Swim ${fmtSwim(s.nonstopM)} non-stop.` : '';
          return Object.assign(base, { title: s.sea ? 'Swim in the sea' : 'Open water swim', tag: 'Open water', detail: `Open water if it is safe (lake or sea), otherwise the pool set.${ns} Sight every 8 to 10 strokes and swim close to other people. Do some swims without a wetsuit. ${s.sea ? 'Get one swim in the sea before race day.' : ''}`.trim(), effort: 'Steady', dist: s.m });
        }
        if (s.kind === 'shake') return Object.assign(base, { title: 'Easy swim', tag: 'Easy swim', detail: `Easy swim, ${fmtSwim(s.m)}. Loosen up, no hard effort.`, effort: 'Easy' });
        const lab = s.kind === 'tech' ? 'Swim: technique' : s.kind === 'long' ? 'Swim: long and steady' : 'Swim';
        return Object.assign(base, { title: lab, tag: s.kind === 'tech' ? 'Swim technique' : 'Swim', detail: `${drill} ${swimMain(s)}. Total about ${fmtSwim(s.m)} (${lengths(s.m)}).${s.kind === 'tech' ? ' Film yourself once a week and compare with your videos.' : ''}`, effort: s.kind === 'tech' ? 'Easy, focus on form' : 'Steady' });
      }
      case 'bike': {
        const base = { dist: null, tag: 'Bike' };
        const min = s.h * 60;
        const trainer = s.weekN <= 10 ? ' Weekdays on the trainer or stationary bike; outside on dry weekends.' : '';
        if (s.kind === 'long') return Object.assign(base, { title: `Long ride: ${fmtMin(min)}`, tag: 'Long ride', detail: `Ride easy by default. Practise drinking and eating on the bike${s.weekN >= 21 ? ' with 60 to 90 g of carbs an hour' : ''}.${s.easyOnly ? ' Keep it very easy after the marathon.' : ''}`, effort: 'Easy to steady' });
        if (s.kind === 'race2x30') return Object.assign(base, { title: `Long ride: ${fmtMin(min)}`, tag: 'Long ride', detail: 'Includes 2 x 30 min at race effort with 10 min easy between. Race fuelling: 60 to 90 g of carbs an hour plus fluid and sodium.', effort: 'Race effort in the blocks' });
        if (s.kind === 'rehearsal') return Object.assign(base, { title: `Dress rehearsal ride: ${fmtMin(min)}`, tag: 'Dress rehearsal', detail: 'Ride in your race kit with your race fuelling. Follow it with the 5 km run off the bike. Note anything that upsets your stomach.', effort: 'Race effort in the middle hour' });
        if (s.kind === 'bigbrick') return Object.assign(base, { title: `Biggest brick: 80 km ride`, tag: 'Brick ride', detail: `80 km (about ${fmtMin(min)}) at steady effort with race fuelling, then run 8 km straight after.`, effort: 'Steady' });
        if (s.kind === 'steady') return Object.assign(base, { title: `Steady ride: ${fmtMin(min)}`, tag: 'Ride', detail: `Mostly easy with ${s.weekN >= 5 ? 'one steady block of 10 to 20 min' : 'a few short steady efforts'}. Use heart rate or perceived effort, no power meter needed.${trainer}`, effort: 'Easy with a steady block' });
        if (s.kind === 'openers') return Object.assign(base, { title: `Bike openers: ${fmtMin(min)}`, tag: 'Openers', detail: 'Easy spin with 3 x 1 min at race effort to wake the legs up.', effort: 'Easy' });
        return Object.assign(base, { title: `Easy ride: ${fmtMin(min)}`, tag: 'Easy ride', detail: s.checkin ? 'Short spin to check the bike after the expo check-in.' : `Easy spin, you can talk in full sentences.${trainer}`, effort: 'Easy' });
      }
      case 'run': {
        const pm = k => P(k);
        const base = { dist: s.km, tag: 'Run' };
        const n = s.km;
        switch (s.kind) {
          case 'long': return Object.assign(base, { title: `Long run: ${n} km`, tag: 'Long run', detail: `Pace ${pm('long')} per km. Start at the slow end and hold it the whole way.${n >= 24 ? ' Practise your marathon fuelling: a gel every 40 min and fluid.' : ''}`, pace: pm('long') });
          case 'tempo': return Object.assign(base, { title: `Run with tempo: ${n} km`, tag: 'Tempo run', detail: `Easy running before and after, with ${s.tempoMin} min at ${pm('tempo')} per km in the middle.`, pace: pm('tempo') });
          case 'brick': return Object.assign(base, { title: `Brick run: ${n} km`, tag: 'Brick run', detail: `Straight off the bike. Pace ${pm('brick')} per km, run by effort. Legs feel heavy for about 10 min, then settle.`, pace: pm('brick') });
          case 'mp': return Object.assign(base, { title: `Run: ${n} km with marathon pace`, tag: 'Run', detail: `Easy running with 3 x 1 km at marathon pace (${pm('marathon')} per km), 2 min jog between.`, pace: pm('marathon') });
          case 'shake': return Object.assign(base, { title: `Shakeout run: ${n} km`, tag: 'Shakeout', detail: 'Very easy, plus 4 x 20 s strides near the end.', pace: pm('easy') });
          default: return Object.assign(base, { title: `Easy run: ${n} km`, tag: 'Easy run', detail: `Pace ${pm('easy')} per km. You can speak in full sentences. Slower than your usual steady runs on purpose.`, pace: pm('easy') });
        }
      }
      case 'lift': {
        const items = S.settings.lifts[s.kind] || [];
        const names = { A: 'Lift A: pull and abs', B: 'Lift B: push', C: 'Lift C: legs and abs' };
        return { title: names[s.kind] + (s.light ? ' (light)' : ''), tag: 'Lift ' + s.kind, detail: (s.light ? 'Light week: 2 sets per exercise, stop well short of failure.' : 'Moderate weight, high reps. Rest 60 to 90 s.'), list: items, dist: null, effort: 'Moderate' };
      }
      case 'race': {
        if (s.kind === 'marathon') return { title: 'Georgina Spring Fling Marathon', tag: 'Race', detail: `42.2 km. Run the first 5 km slower than feels right. Goal range ${P('marathon')} per km, adjust after your 30 km long run. Fuel a gel every 40 min with water.`, dist: 42.2, race: true, effort: 'Race day' };
        if (s.kind === 'olympic') return { title: 'Supertri Toronto: Olympic', tag: 'Race', detail: '1.5 km swim, 40 km bike, 10 km run. Treat it as a rehearsal for transitions, fuelling and pacing. Confirm the date and distance with the organiser.', dist: null, race: true, effort: 'Race day' };
        return { title: 'IRONMAN 70.3 Cozumel', tag: 'Race', detail: `1.9 km swim, 90 km bike, 21.1 km run. Heat is the hard part. Run the first 5 km slower than feels right. Target ${P('race70')} per km. Confirm the date on ironman.com.`, dist: null, race: true, effort: 'Race day' };
      }
      default:
        return s.kind === 'travel' ? { title: 'Rest and travel', tag: 'Rest', detail: 'Arrive 4 to 5 days early. Rest, hydrate, nothing new in food or gear.', dist: null } : { title: 'Rest', tag: 'Rest', detail: 'No training. Walk if your legs feel stiff.', dist: null };
    }
  }

  function minutes(s) {
    switch (s.sport) {
      case 'swim': return s.m / 100 * 2.333;
      case 'bike': return s.h * 60;
      case 'run': return s.km * (s.kind === 'long' ? paceMid(P('long')) : s.kind === 'brick' ? paceMid(P('brick')) : s.kind === 'tempo' ? paceMid(P('easy')) * 0.92 : paceMid(P('easy')));
      case 'lift': return s.light ? 35 : 55;
      case 'race': return s.kind === 'marathon' ? 215 : s.kind === 'olympic' ? 150 : 330;
      default: return 0;
    }
  }

  // ---------- week assembly with Busy Week logic ----------
  function weekData(n) {
    const w = PLAN.build(n);
    const level = S.busy[n] || 0;
    const all = [];
    w.days.forEach((ds, d) => ds.forEach(s => { s.weekN = n; s.dayI = d; all.push(s); }));
    const dropped = new Set();
    if (level >= 1) all.forEach(s => { if (s.sport === 'lift') dropped.add(s.id); });
    if (level >= 2) {
      const runs = all.filter(s => s.sport === 'run' && s.kind !== 'long' && !s.key && !dropped.has(s.id));
      if (runs.length) { runs.sort((a, b) => a.km - b.km); dropped.add(runs[0].id); }
    }
    return { w, all, dropped, level };
  }
  function totals(n) {
    const { all, dropped } = weekData(n);
    const t = { swim: 0, bike: 0, run: 0, lifts: 0, min: 0, count: 0, doneCount: 0, doneMin: 0 };
    all.forEach(s => {
      if (dropped.has(s.id) || s.sport === 'rest') return;
      const m = minutes(s);
      t.count++; t.min += m;
      if (s.sport === 'swim') t.swim += s.m;
      if (s.sport === 'bike') t.bike += s.h;
      if (s.sport === 'run') t.run += s.km;
      if (s.sport === 'lift') t.lifts++;
      if (s.sport === 'race' && s.kind === 'marathon') t.run += 42.2;
      const dn = S.done[s.id];
      if (dn && !dn.skipped) { t.doneCount++; t.doneMin += dn.min != null ? dn.min : m; }
    });
    return t;
  }

  // ---------- views ----------
  const phaseColor = { Foundation: '#60a5fa', Base: '#8b5cf6', Build: '#f59e0b', Peak: '#ef4444', Taper: '#30d158' };

  function ring(pct, label, sub) {
    const r = 34, c = 2 * Math.PI * r, off = c * (1 - Math.min(1, pct));
    return `<div class="ring"><svg viewBox="0 0 80 80" width="84" height="84"><circle cx="40" cy="40" r="${r}" class="ring-bg"/><circle cx="40" cy="40" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 40 40)"/></svg><div class="ring-t"><b>${label}</b><span>${sub || ''}</span></div></div>`;
  }

  function sessionCard(s, o) {
    o = o || {};
    const x = describe(s);
    const dn = S.done[s.id];
    const dropped = o.dropped;
    const rows = [];
    const dur = minutes(s);
    if (dur) rows.push(['Duration', fmtMin(dur)]);
    if (s.sport === 'swim') rows.push(['Distance', fmtSwim(s.m)]);
    else if (s.sport === 'run') rows.push(['Distance', s.km + ' km']);
    else if (s.sport === 'race' && x.dist) rows.push(['Distance', x.dist + ' km']);
    if (x.pace) rows.push(['Target pace', x.pace + ' /km']);
    if (x.effort) rows.push(['Effort', x.effort]);
    const pill = dn ? (dn.skipped ? '<span class="pill grey">SKIPPED</span>' : '<span class="pill green">DONE</span>') : dropped ? '<span class="pill grey">DROPPED</span>' : s.key ? '<span class="pill purple">KEY</span>' : '';
    const heat = s.heat ? '<div class="heat">Heat prep: finish with a 20 to 30 min hot bath or sauna.</div>' : '';
    const list = x.list && x.list.length ? `<ul class="lift">${x.list.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
    let actions = '';
    if (s.sport !== 'rest' && !dropped) {
      if (dn) actions = `<div class="btnrow"><button class="btn ghost" data-a="undo" data-id="${s.id}">Undo</button></div>${dn.min != null && !dn.skipped ? `<div class="actual">Logged: ${dn.min} min${dn.dist ? ', ' + esc(dn.dist) : ''}${dn.effort ? ', effort ' + esc(dn.effort) + '/10' : ''}${dn.note ? '. ' + esc(dn.note) : ''}</div>` : ''}`;
      else actions = `<div class="btnrow"><button class="btn primary" data-a="log" data-id="${s.id}">Log and mark done</button><button class="btn ghost" data-a="skip" data-id="${s.id}">Skip</button></div>`;
    }
    return `<section class="card sport-${s.sport} ${dropped ? 'is-dropped' : ''} ${dn && !dn.skipped ? 'is-done' : ''}">
      <div class="card-top"><span class="eyebrow sp">${esc(x.tag.toUpperCase())}</span>${pill}</div>
      <h3>${esc(x.title)}</h3>
      <p class="muted">${esc(x.detail)}</p>${list}${heat}
      ${rows.length ? `<div class="rows">${rows.map(r => `<div class="row"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('')}</div>` : ''}
      ${actions}</section>`;
  }

  function dayView(n, d, o) {
    o = o || {};
    const { w, all, dropped, level } = weekData(n);
    const date = dateOf(n, d);
    const ses = w.days[d];
    const t = totals(n);
    const doneAll = ses.filter(s => s.sport !== 'rest' && !dropped.has(s.id));
    let h = '';
    if (o.back) h += `<button class="back" data-a="backWeek">&#8249; Week ${n}</button>`;
    h += `<div class="eyebrow">WEEK ${n} &middot; ${w.phase.toUpperCase()}${w.down ? ' &middot; DOWN WEEK' : ''}</div><h1>${fmtDate(date)}</h1>`;
    if (level) h += `<div class="banner">Busy week mode: ${level === 1 ? 'lifting is dropped' : 'lifting and the shortest run are dropped'}. Long ride, long swim and long run stay.</div>`;
    if (!ses.length) h += '<section class="card"><h3>Rest day</h3><p class="muted">Nothing planned.</p></section>';
    ses.forEach(s => { h += sessionCard(s, { dropped: dropped.has(s.id) }); });
    if (o.today) {
      h += `<section class="card"><div class="eyebrow">THIS WEEK</div><div class="split">${ring(t.count ? t.doneCount / t.count : 0, `${t.doneCount}/${t.count}`, 'sessions')}<div class="rows grow">
        <div class="row"><span>Swim</span><b>${fmtSwim(t.swim)}</b></div><div class="row"><span>Bike</span><b>${fmtH(t.bike)}</b></div><div class="row"><span>Run</span><b>${Math.round(t.run)} km</b></div><div class="row"><span>Plan</span><b>${fmtH(t.min / 60)}</b></div></div></div></section>`;
      if (n < 37 || d < 6) {
        const nd = d < 6 ? [n, d + 1] : [n + 1, 0];
        const tm = PLAN.build(nd[0]);
        const sum = tm.days[nd[1]].map(s => describe(s).tag).join(' + ') || 'Rest';
        h += `<section class="card"><div class="eyebrow">TOMORROW &middot; ${fmtDate(dateOf(nd[0], nd[1])).toUpperCase()}</div><h3>${esc(sum)}</h3></section>`;
      }
    }
    return h;
  }

  function viewToday() {
    const idx = dayIndexToday();
    const start = parseISO(S.settings.startDate);
    if (idx < 0) {
      const wk = PLAN.build(1);
      return `<div class="eyebrow">COZUMEL 70.3 &middot; SEP 19, 2027</div><h1>Plan starts in ${-idx} day${idx === -1 ? '' : 's'}</h1>
        <section class="card"><div class="eyebrow">PLAN SUMMARY</div><div class="rows"><div class="row"><span>Start</span><b>${fmtDate(start)}</b></div><div class="row"><span>Length</span><b>37 weeks</b></div><div class="row"><span>Peak week</span><b>about 12.5 h</b></div><div class="row"><span>Marathon</span><b>${fmtDate(dateOf(17, 6))}</b></div><div class="row"><span>Supertri Olympic</span><b>${fmtDate(dateOf(29, 6))}</b></div><div class="row"><span>Race</span><b>${fmtDate(dateOf(37, 6))}</b></div></div></section>
        <div class="eyebrow gap">FIRST SESSIONS &middot; ${fmtDate(start).toUpperCase()}</div>${wk.days[0].map(s => sessionCard(s, { dropped: false }).replace(/<div class="btnrow">[\s\S]*?<\/div>/, '')).join('')}`;
    }
    if (idx >= 259) return `<div class="eyebrow">COZUMEL 70.3</div><h1>Plan complete</h1><section class="card"><h3>Race day has passed.</h3><p class="muted">Open Week to look back through your training, or reset the plan in Settings.</p></section>`;
    return dayView(Math.floor(idx / 7) + 1, idx % 7, { today: true });
  }

  function viewWeek() {
    if (ui.week == null) ui.week = currentWeek();
    const n = ui.week;
    if (ui.day != null) return dayView(n, ui.day, { back: true });
    const { w, dropped, level } = weekData(n);
    const t = totals(n);
    const start = dateOf(n, 0), end = dateOf(n, 6);
    const rib = [];
    for (let i = 1; i <= 37; i++) {
      const tt = totals(i);
      const full = tt.count && tt.doneCount >= tt.count;
      rib.push(`<button class="rb ${i === n ? 'cur' : ''} ${full ? 'full' : tt.doneCount ? 'part' : ''}" style="--c:${phaseColor[PLAN.phaseOf(i)]}" data-a="goWeek" data-n="${i}">${i}</button>`);
    }
    let h = `<div class="stepper"><button data-a="stepWeek" data-d="-1" ${n <= 1 ? 'disabled' : ''}>&#8249;</button><div><div class="eyebrow">${w.phase.toUpperCase()}${w.down ? ' &middot; DOWN WEEK' : ''}</div><h1>Week ${n}</h1><div class="muted">${fmtDate(start)} to ${fmtDate(end)}</div></div><button data-a="stepWeek" data-d="1" ${n >= 37 ? 'disabled' : ''}>&#8250;</button></div>`;
    h += `<div class="ribbon">${rib.join('')}</div>`;
    if (w.note) h += `<section class="card"><div class="eyebrow">KEY SESSION</div><p>${esc(w.note)}</p></section>`;
    h += `<section class="card"><div class="eyebrow">VOLUME</div><div class="rows">
      <div class="row"><span>Swim</span><b>${fmtSwim(t.swim)}</b></div><div class="row"><span>Bike</span><b>${fmtH(t.bike)}</b></div><div class="row"><span>Run</span><b>${Math.round(t.run * 10) / 10} km</b></div><div class="row"><span>Lifts</span><b>${t.lifts}</b></div><div class="row"><span>Planned time</span><b>${fmtH(t.min / 60)}</b></div><div class="row"><span>Done</span><b>${t.doneCount} of ${t.count} sessions, ${fmtH(t.doneMin / 60)}</b></div></div></section>`;
    h += `<section class="card"><div class="eyebrow">BUSY WEEK</div><p class="muted">Cuts lifting first, then the shortest run. The long ride, long swim and long run always stay.</p><div class="seg">${['Normal', 'Busy', 'Very busy'].map((l, i) => `<button class="${level === i ? 'on' : ''}" data-a="busy" data-l="${i}">${l}</button>`).join('')}</div></section>`;
    h += `<div class="eyebrow gap">DAYS</div>`;
    const tIdx = dayIndexToday();
    for (let d = 0; d < 7; d++) {
      const ss = w.days[d];
      const real = ss.filter(s => s.sport !== 'rest');
      const doneN = real.filter(s => S.done[s.id] && !S.done[s.id].skipped).length;
      const isToday = tIdx === (n - 1) * 7 + d;
      h += `<button class="dayrow ${isToday ? 'today' : ''}" data-a="openDay" data-d="${d}"><div class="dl"><b>${DAYS[d]}</b><span>${MONTHS[dateOf(n, d).getMonth()]} ${dateOf(n, d).getDate()}</span></div><div class="dm">${real.length ? real.map(s => `<span class="chip sport-${s.sport} ${dropped.has(s.id) ? 'dr' : ''} ${S.done[s.id] && !S.done[s.id].skipped ? 'dn' : ''}">${esc(describe(s).tag)}</span>`).join('') : '<span class="muted">Rest</span>'}</div><div class="dc">${real.length && doneN === real.length ? '&#10003;' : ''}</div></button>`;
    }
    h += `<section class="card gapt"><div class="eyebrow">WEEK NOTES</div><textarea data-w="${n}" class="area" rows="3" placeholder="Energy, niggles, what to change">${esc(S.weekNotes[n] || '')}</textarea></section>`;
    return h;
  }

  function milestoneList() {
    const m = [];
    const tests = PLAN.TESTS;
    Object.keys(tests).forEach(wk => m.push({ id: 'test' + wk, title: `Swim test: ${num(tests[wk])} m non-stop`, wk: +wk, d: 4, type: 'Test', input: 'Time' }));
    m.push({ id: 'georgina', title: 'Georgina Spring Fling Marathon', wk: 17, d: 6, type: 'Race', input: 'Finish time', note: 'Check the date, bib pickup and the full-marathon option on the race site.' });
    m.push({ id: 'openwater', title: 'First open-water swim', wk: 20, d: 2, type: 'Test', input: 'Notes' });
    m.push({ id: 'supertri', title: 'Supertri Toronto: Olympic', wk: 29, d: 6, type: 'Race', input: 'Finish time', note: 'Check the date and the Olympic distance on the Supertri site.' });
    m.push({ id: 'flights', title: 'Book flights and bike transport', wk: 28, d: 0, type: 'Admin' });
    m.push({ id: 'rehearsal', title: 'Dress rehearsal: 3 h ride + 5 km run', wk: 31, d: 5, type: 'Test', input: 'Notes' });
    m.push({ id: 'brick', title: 'Biggest brick: 80 km ride + 8 km run', wk: 33, d: 5, type: 'Test', input: 'Notes' });
    m.push({ id: 'longow', title: 'Last long open-water swim: 2 km', wk: 34, d: 4, type: 'Test', input: 'Time' });
    m.push({ id: 'race', title: 'IRONMAN 70.3 Cozumel', wk: 37, d: 6, type: 'Race', input: 'Finish time', note: 'Confirm the 2027 date and open entry on ironman.com.' });
    m.forEach(x => { x.date = dateOf(x.wk, x.d); });
    m.push({ id: 'bike', title: 'Order the bike (made to order, 10 to 25 business days)', date: parseISO('2027-02-01'), type: 'Admin' });
    m.push({ id: 'fit', title: 'Bike fit once the bike arrives', date: parseISO('2027-03-15'), type: 'Admin' });
    return m.sort((a, b) => a.date - b.date);
  }

  function viewMilestones() {
    const list = milestoneList();
    const t0 = today0();
    const next = list.find(m => !S.checks['m:' + m.id] && m.date >= t0);
    let h = `<div class="eyebrow">TESTS, RACES AND ADMIN</div><h1>Milestones</h1>`;
    if (next) h += `<section class="card accent"><div class="eyebrow">NEXT UP</div><h3>${esc(next.title)}</h3><p class="muted">${fmtDate(next.date)} &middot; in ${Math.max(0, Math.round((next.date - t0) / 864e5))} days</p></section>`;
    list.forEach(m => {
      const done = !!S.checks['m:' + m.id];
      h += `<section class="card ms ${done ? 'is-done' : ''}"><div class="card-top"><span class="eyebrow">${esc(m.type.toUpperCase())}${m.wk ? ' &middot; WEEK ' + m.wk : ''}</span><button class="tick ${done ? 'on' : ''}" data-a="check" data-k="m:${m.id}" aria-label="Mark ${esc(m.title)}">${done ? '&#10003;' : ''}</button></div>
        <h3>${esc(m.title)}</h3><div class="muted">${fmtDate(m.date)}</div>${m.note ? `<p class="muted small">${esc(m.note)}</p>` : ''}
        ${m.input ? `<input class="field" data-r="${m.id}" placeholder="${esc(m.input)}" value="${esc(S.results[m.id] || '')}">` : ''}</section>`;
    });
    h += `<div class="eyebrow gap">GEAR CHECKLIST</div>`;
    GEAR.forEach(([title, items]) => {
      h += `<section class="card"><div class="eyebrow">${esc(title.toUpperCase())}</div>`;
      items.forEach(([id, name, price]) => {
        const on = !!S.checks['g:' + id];
        h += `<button class="gear ${on ? 'on' : ''}" data-a="check" data-k="g:${id}"><span class="tick ${on ? 'on' : ''}">${on ? '&#10003;' : ''}</span><span class="gn">${esc(name)}</span><span class="gp">${esc(price)}</span></button>`;
      });
      h += '</section>';
    });
    return h;
  }

  function viewSettings() {
    const s = S.settings;
    const f = (label, key, val, extra) => `<div class="row"><span>${label}</span><input class="field inline" data-s="${key}" value="${esc(val)}" ${extra || ''}></div>`;
    let h = `<div class="eyebrow">PLAN AND PHONE</div><h1>Settings</h1>`;
    h += `<section class="card"><div class="eyebrow">PLAN</div><div class="rows">
      <div class="row"><span>Start Monday</span><input type="date" class="field inline" data-s="startDate" value="${esc(s.startDate)}"></div>
      <div class="row"><span>Swim units</span><div class="seg small"><button class="${s.units === 'yd' ? 'on' : ''}" data-a="units" data-u="yd">Yards</button><button class="${s.units === 'm' ? 'on' : ''}" data-a="units" data-u="m">Metres</button></div></div>
      <div class="row"><span>Pool length (${unitName()})</span><input type="number" class="field inline" data-s="pool" value="${esc(s.pool)}" min="10" max="100"></div></div></section>`;
    h += `<section class="card"><div class="eyebrow">RUN PACES (MIN PER KM)</div><div class="rows">
      ${['easy:Easy', 'long:Long run', 'tempo:Tempo', 'brick:Off the bike', 'marathon:Marathon', 'race70:70.3 race'].map(x => { const [k, l] = x.split(':'); return `<div class="row"><span>${l}</span><input class="field inline" data-p="${k}" value="${esc(s.paces[k])}"></div>`; }).join('')}</div>
      <p class="muted small">Set from your Strava runs. Your half marathon of 1:57:42 is about 5:34 per km on a fresh day, so a 70.3 run in the heat will probably sit above 5:35. Reset the marathon and 70.3 targets after your 30 km long run.</p></section>`;
    h += `<section class="card"><div class="eyebrow">LIFTS (ONE EXERCISE PER LINE)</div>${['A', 'B', 'C'].map(k => `<div class="muted small">Lift ${k}</div><textarea class="area" rows="6" data-l="${k}">${esc(s.lifts[k].join('\n'))}</textarea>`).join('')}</section>`;
    h += `<section class="card"><div class="eyebrow">DAILY REMINDER</div><div class="rows">
      <div class="row"><span>Time</span><input type="time" class="field inline" data-s="reminder" value="${esc(s.reminder)}"></div>
      <div class="row"><span>ntfy topic</span><input class="field inline" data-s="ntfyTopic" placeholder="e.g. oakley-cozumel-83x" value="${esc(s.ntfyTopic)}"></div></div>
      <p class="muted small">Most reliable on iPhone: export the calendar file and open it. Every training day gets an event with an alert at ${esc(s.reminder)}. For push notifications, install the free ntfy app, subscribe to your topic, and this app schedules the next 3 days each time you open it.</p>
      <div class="btnrow col"><button class="btn primary" data-a="ics">Export calendar (.ics)</button><button class="btn ghost" data-a="ntfy">Schedule next 3 days with ntfy</button><button class="btn ghost" data-a="testNotif">Test notification</button></div></section>`;
    h += `<section class="card"><div class="eyebrow">BACKUP</div><p class="muted small">Everything lives on this phone. Export a backup now and then.</p><div class="btnrow col"><button class="btn ghost" data-a="export">Export JSON backup</button><label class="btn ghost filebtn">Import JSON backup<input type="file" accept="application/json,.json" data-a="import" hidden></label><button class="btn danger" data-a="reset">Reset all progress</button></div></section>`;
    return h;
  }

  // ---------- sheet (log) ----------
  function sheetHtml() {
    if (!ui.sheet) return '';
    const id = ui.sheet.id;
    const s = findSession(id);
    if (!s) return '';
    const x = describe(s);
    const defDist = s.sport === 'swim' ? toUnit(s.m) : s.sport === 'run' ? s.km : '';
    const distLabel = s.sport === 'swim' ? unitName() : 'km';
    return `<div class="scrim" data-a="closeSheet"></div><div class="sheet"><div class="grab"></div><div class="eyebrow">LOG SESSION</div><h3>${esc(x.title)}</h3>
      <div class="grid2"><label>Time (min)<input id="lg-min" type="number" inputmode="numeric" class="field" value="${Math.round(minutes(s))}"></label>
      <label>Distance (${distLabel})<input id="lg-dist" type="number" inputmode="decimal" class="field" value="${defDist}"></label></div>
      <label>Effort (1 to 10)<input id="lg-eff" type="number" inputmode="numeric" min="1" max="10" class="field" placeholder="6"></label>
      <label>Notes<textarea id="lg-note" class="area" rows="2" placeholder="How it felt, pace, anything to change"></textarea></label>
      <button class="btn primary big" data-a="saveLog" data-id="${id}">Save session</button></div>`;
  }
  function findSession(id) {
    const m = /^w(\d+)d(\d+)s(\d+)$/.exec(id || '');
    if (!m) return null;
    const w = PLAN.build(+m[1]);
    const s = w.days[+m[2]][+m[3]];
    if (s) { s.weekN = +m[1]; s.dayI = +m[2]; }
    return s;
  }

  // ---------- render ----------
  function render(keepScroll) {
    const y = window.scrollY;
    const v = document.getElementById('view');
    let h = '';
    if (ui.tab === 'today') h = viewToday();
    else if (ui.tab === 'week') h = viewWeek();
    else if (ui.tab === 'milestones') h = viewMilestones();
    else h = viewSettings();
    v.innerHTML = h;
    document.getElementById('sheet-root').innerHTML = sheetHtml();
    document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
    const t = document.getElementById('toast');
    t.textContent = ui.toast; t.classList.toggle('show', !!ui.toast);
    window.scrollTo(0, keepScroll ? y : 0);
  }
  function toast(msg) { ui.toast = msg; render(true); setTimeout(() => { ui.toast = ''; const t = document.getElementById('toast'); if (t) t.classList.remove('show'); }, 2200); }

  // ---------- reminders ----------
  function daySummary(n, d, honorBusy) {
    const { w, dropped } = weekData(n);
    const ss = w.days[d].filter(s => s.sport !== 'rest' && !(honorBusy && dropped.has(s.id)));
    return { ss, text: ss.map(s => describe(s).title).join(' + '), mins: ss.reduce((a, s) => a + minutes(s), 0) };
  }
  function ascii(t) { return String(t).replace(/[^\x20-\x7E]/g, '-'); }
  function fold(line) { const out = []; while (line.length > 73) { out.push(line.slice(0, 73)); line = ' ' + line.slice(73); } out.push(line); return out.join('\r\n'); }
  function exportICS() {
    const [hh, mm] = S.settings.reminder.split(':').map(Number);
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cozumel703//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Cozumel 70.3 training'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    for (let n = 1; n <= 37; n++) for (let d = 0; d < 7; d++) {
      const { ss, text, mins } = daySummary(n, d, false);
      if (!ss.length) continue;
      const dt = dateOf(n, d);
      const ymd = `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}`;
      const end = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), hh, mm + 30);
      L.push('BEGIN:VEVENT', `UID:cz703-w${n}d${d}@local`, `DTSTAMP:${stamp}`,
        `DTSTART:${ymd}T${pad(hh)}${pad(mm)}00`, `DTEND:${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`,
        fold('SUMMARY:' + ascii(`Wk${n} ${DAYS[d]}: ${text}`).replace(/[,;]/g, ' ')),
        fold('DESCRIPTION:' + ascii(ss.map(s => describe(s).title + ' (' + fmtMin(minutes(s)) + ')').join(' / ')).replace(/[,;]/g, ' ')),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Training today', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    download('cozumel-703-training.ics', 'text/calendar', L.join('\r\n'));
  }
  function download(name, type, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  async function scheduleNtfy(silent) {
    const topic = S.settings.ntfyTopic.trim();
    if (!topic) { if (!silent) toast('Add an ntfy topic first'); return; }
    const [hh, mm] = S.settings.reminder.split(':').map(Number);
    const idx0 = dayIndexToday();
    let sent = 0;
    for (let i = 0; i < 3; i++) {
      const idx = idx0 + i;
      if (idx < 0 || idx >= 259) continue;
      const n = Math.floor(idx / 7) + 1, d = idx % 7;
      const { ss, text } = daySummary(n, d, true);
      if (!ss.length) continue;
      const dt = dateOf(n, d);
      const when = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), hh, mm);
      const ms = when - Date.now();
      if (ms < 60000 || ms > 71 * 3600 * 1000) continue;
      const key = iso(dt) + '@' + S.settings.reminder;
      if (S.ntfySent[key]) continue;
      try {
        const r = await fetch('https://ntfy.sh/' + encodeURIComponent(topic), { method: 'POST', headers: { Title: ascii(`Week ${n} ${DAYS[d]}`), Delay: String(Math.floor(when / 1000)), Tags: 'runner' }, body: ascii(text) });
        if (r.ok) { S.ntfySent[key] = 1; sent++; }
      } catch (e) { /* offline */ }
    }
    save();
    if (!silent) toast(sent ? `Scheduled ${sent} reminder${sent > 1 ? 's' : ''}` : 'Nothing new to schedule');
  }
  async function testNotif() {
    if (!('Notification' in window)) return toast('Notifications are not supported here');
    const p = await Notification.requestPermission();
    if (p !== 'granted') return toast('Notifications are blocked');
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    const opts = { body: 'Reminders can reach you while the app is open.', icon: 'icons/icon-192.png' };
    if (reg) reg.showNotification('Cozumel 70.3', opts); else new Notification('Cozumel 70.3', opts);
  }

  // ---------- events ----------
  const A = {
    tab: el => { ui.tab = el.dataset.tab; ui.day = null; render(); },
    log: el => { ui.sheet = { id: el.dataset.id }; render(true); },
    closeSheet: () => { ui.sheet = null; render(true); },
    saveLog: el => {
      const g = i => document.getElementById(i).value;
      S.done[el.dataset.id] = { at: Date.now(), min: +g('lg-min') || 0, dist: g('lg-dist') ? g('lg-dist') + ' ' + (findSession(el.dataset.id).sport === 'swim' ? unitName() : 'km') : '', effort: g('lg-eff'), note: g('lg-note') };
      ui.sheet = null; save(); render(true);
    },
    skip: el => { S.done[el.dataset.id] = { at: Date.now(), skipped: true }; save(); render(true); },
    undo: el => { delete S.done[el.dataset.id]; save(); render(true); },
    stepWeek: el => { ui.week = Math.max(1, Math.min(37, ui.week + +el.dataset.d)); render(); },
    goWeek: el => { ui.week = +el.dataset.n; ui.day = null; render(); },
    openDay: el => { ui.day = +el.dataset.d; render(); },
    backWeek: () => { ui.day = null; render(); },
    busy: el => { S.busy[ui.week] = +el.dataset.l; save(); render(true); },
    check: el => { const k = el.dataset.k; S.checks[k] = !S.checks[k]; save(); render(true); },
    units: el => { S.settings.units = el.dataset.u; S.settings.pool = el.dataset.u === 'yd' ? 25 : 25; save(); render(true); },
    ics: exportICS,
    ntfy: () => scheduleNtfy(false),
    testNotif,
    export: () => download('cozumel-703-backup.json', 'application/json', JSON.stringify(S, null, 2)),
    reset: () => { if (confirm('Delete all logged sessions, checks and settings on this phone?')) { localStorage.removeItem(KEY); S = defaults(); ui.week = null; ui.day = null; render(); } }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el || el.tagName === 'INPUT') return;
    if (A[el.dataset.a]) A[el.dataset.a](el, e);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.a === 'import') {
      const f = t.files[0]; if (!f) return;
      f.text().then(txt => { try { const d = JSON.parse(txt); if (!d.settings || !d.done) throw new Error('bad'); localStorage.setItem(KEY, JSON.stringify(d)); S = load(); render(); toast('Backup imported'); } catch (err) { toast('That file is not a valid backup'); } });
      return;
    }
    if (t.dataset.s) {
      let v = t.type === 'number' ? +t.value : t.value;
      if (t.dataset.s === 'startDate') { const d = parseISO(v); const back = (d.getDay() + 6) % 7; if (back) { v = iso(addDays(d, -back)); toast('Moved to the Monday of that week'); } }
      S.settings[t.dataset.s] = v; save(); if (t.dataset.s === 'startDate' || t.dataset.s === 'pool') render(true);
    }
    else if (t.dataset.p) { S.settings.paces[t.dataset.p] = t.value; save(); }
    else if (t.dataset.l) { S.settings.lifts[t.dataset.l] = t.value.split('\n').map(x => x.trim()).filter(Boolean); save(); }
    else if (t.dataset.r) { S.results[t.dataset.r] = t.value; save(); }
    else if (t.dataset.w) { S.weekNotes[t.dataset.w] = t.value; save(); }
  });
  document.querySelectorAll('.tabbar button').forEach(b => b.addEventListener('click', () => A.tab(b)));

  // ---------- boot ----------
  render();
  if (S.settings.ntfyTopic) scheduleNtfy(true);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  window.__tri = { S: () => S, ui, weekData, totals, describe, minutes, render, milestoneList, exportICS: () => { }, A };
})();
