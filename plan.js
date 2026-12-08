/* plan.js - the 37-week plan, built from the Google Doc table.
   Structure lives here. Text (paces, lifts, units) is filled in at render time from settings. */
(function () {
  const RAW = {
    1: [1200, 1.5, 25, 3], 2: [1600, 2, 28, 3], 3: [2000, 2.5, 30, 3], 4: [1600, 2, 24, 3],
    5: [2800, 3, 30, 3], 6: [3000, 3.25, 31, 3], 7: [3200, 3.5, 32, 3], 8: [2400, 2.5, 26, 3],
    9: [3400, 3.5, 32, 3], 10: [3600, 3.75, 33, 3], 11: [3800, 4, 34, 2], 12: [2800, 3, 28, 2],
    13: [4000, 4, 34, 2], 14: [4200, 4.25, 35, 2], 15: [4400, 4.5, 35, 2], 16: [3000, 3.25, 26, 2],
    17: [4200, 4.25, 34, 2], 18: [4400, 4.75, 35, 2], 19: [4600, 5, 36, 2], 20: [3400, 3.75, 28, 2],
    21: [4600, 5, 36, 2], 22: [4600, 5, 36, 2], 23: [4200, 4.25, 30, 2], 24: [3600, 3.75, 30, 2],
    25: [4600, 5, 36, 2], 26: [4800, 5.25, 37, 2], 27: [4800, 5.25, 37, 2], 28: [3800, 4, 30, 2],
    29: [4800, 5.25, 36, 2], 30: [4800, 5.5, 37, 1], 31: [4800, 5.5, 37, 1], 32: [3600, 4, 28, 2],
    33: [4800, 5.25, 37, 1], 34: [4400, 4.5, 32, 1], 35: [3800, 3.75, 26, 1], 36: [3000, 3, 22, 1],
    37: [2000, 1.5, 12, 1]
  };
  const DOWN = [4, 8, 12, 16, 20, 24, 28, 32];
  const TESTS = { 4: 400, 6: 800, 10: 1200, 14: 1500, 16: 1900 };
  const LONGRIDE = [0, 1, 1, 1.25, 1.5, 1.5, 1.5, 1.75, 2, 1.75, 2, 2.25, 2.5, 2.5, 2.5, 2.5, 2, 1.5, 2, 3,
    2.25, 3, 3.25, 2.5, 2.5, 3.25, 3.5, 3.5, 2.5, 2, 4, 3, 2.5, 3.25, 2.5, 2.25, 1.75, 0.5];
  // Marathon block (Georgina, Sun May 2 = end of week 17). These long runs are my addition, not in the Doc.
  const LONGRUN_MARATHON = { 10: 20, 11: 22, 12: 16, 13: 26, 14: 30, 15: 24, 16: 16 };
  const NOTES = {
    1: 'First week. Learn swim technique from videos, ride easy on your stationary bike. Book a bike fit for when your bike arrives (March).',
    4: 'Down week. Swim test: 400 m non-stop on Friday. First 1 h 30 min ride.',
    6: 'Swim test: 800 m non-stop on Friday.',
    8: 'Down week. 2 h ride.',
    10: 'Swim test: 1,200 m non-stop on Friday. Long run starts building for the marathon.',
    12: 'Down week. 2 h 30 min ride.',
    14: 'Swim test: 1,500 m non-stop. Longest run of the marathon block (30 km).',
    16: 'Swim test: 1,900 m non-stop. Marathon taper begins, cut run volume.',
    17: 'Marathon week. Georgina Spring Fling Marathon on Sunday. Keep everything short and easy before it.',
    18: 'Recovery week after the marathon. Easy sessions only. Walk the first two days if your legs need it.',
    20: 'Down week. Start open-water swims (wetsuit while the water is cold).',
    24: 'Down week.',
    26: 'First 3 h 30 min ride.',
    28: 'Down week. Book flights and bike transport.',
    29: 'Supertri Toronto Olympic triathlon on Sunday. Short, sharp sessions before it.',
    30: '4 h ride including 2 x 30 min at race effort.',
    31: 'Dress rehearsal: 3 h ride + 5 km run off the bike, with race fuelling.',
    32: 'Down week.',
    33: 'Biggest brick: 80 km ride + 8 km run. Start heat prep.',
    34: 'Last long swim in open water, 2 km non-stop.',
    36: 'Taper. Keep short race-pace efforts and cut volume.',
    37: 'Race week. IRONMAN 70.3 Cozumel on Sunday (confirm the date on ironman.com).'
  };

  const r5 = (x, step) => Math.max(step, Math.round(x / step) * step);
  const phaseOf = n => n <= 4 ? 'Foundation' : n <= 16 ? 'Base' : n <= 28 ? 'Build' : n <= 35 ? 'Peak' : 'Taper';

  const cache = {};
  function build(n) {
    if (cache[n]) return cache[n];
    const [swimM, bikeH, runKm, lifts] = RAW[n];
    const days = [[], [], [], [], [], [], []];
    const down = DOWN.includes(n);
    const add = (d, s) => { s.id = `w${n}d${d}s${days[d].length}`; s.weekN = n; s.dayI = d; days[d].push(s); };
    const swim = (kind, m, x) => Object.assign({ sport: 'swim', kind, m }, x || {});
    const bike = (kind, h, x) => Object.assign({ sport: 'bike', kind, h }, x || {});
    const run = (kind, km, x) => Object.assign({ sport: 'run', kind, km }, x || {});
    const lift = (k, x) => Object.assign({ sport: 'lift', kind: k }, x || {});
    const race = (kind) => ({ sport: 'race', kind, key: true });
    const heat = n >= 33 && n <= 37;
    const brickKm = n === 33 ? 8 : n === 31 ? 5 : n < 17 ? 0 : (n === 36 || n === 32 || n === 35) ? 3 : Math.min(5, 3 + Math.floor((n - 17) / 5));

    // Race and special weeks
    if (n === 17) {
      add(0, swim('tech', 1000));
      add(1, lift('A', { light: true })); add(1, bike('steady', 1));
      add(2, swim('steady', 1000)); add(2, run('easy', 5));
      add(3, run('mp', 6));
      add(4, swim('shake', 1000)); add(4, bike('easy', 0.5));
      add(5, run('shake', 3));
      add(6, race('marathon'));
    } else if (n === 18) {
      add(0, { sport: 'rest', kind: 'recover' });
      add(1, swim('tech', 1500)); add(1, bike('easy', 0.75));
      add(2, run('easy', 5));
      add(3, swim('steady', 1500)); add(3, lift('A', { light: true }));
      add(4, bike('easy', 1));
      add(5, bike('long', 2, { key: true, easyOnly: true }));
      add(6, run('long', 10, { key: true }));
    } else if (n === 29) {
      add(0, swim('tech', 1200));
      add(1, lift('A', { light: true })); add(1, bike('steady', 1));
      add(2, swim('steady', 1200)); add(2, run('easy', 5));
      add(3, run('tempo', 6, { tempoMin: 15 }));
      add(4, swim('shake', 800)); add(4, bike('easy', 0.5));
      add(5, swim('ow', 400)); add(5, bike('openers', 0.5)); add(5, run('shake', 2));
      add(6, race('olympic'));
    } else if (n === 37) {
      add(0, swim('tech', 1000, { heat: true }));
      add(1, lift('A', { light: true })); add(1, bike('steady', 0.75));
      add(2, run('easy', 5, { heat: true })); add(2, swim('ow', 800));
      add(3, bike('openers', 0.5)); add(3, run('shake', 3));
      add(4, { sport: 'rest', kind: 'travel' });
      add(5, swim('ow', 400, { sea: true })); add(5, bike('easy', 0.25, { checkin: true }));
      add(6, race('half70'));
    } else if (n <= 4) {
      const longH = LONGRIDE[n];
      const tueH = Math.max(0.5, bikeH - longH);
      const sw = r5(swimM / 2, 50);
      const longRun = Math.max(8, runKm - 18);
      add(0, lift('A')); add(0, run('easy', 5));
      add(1, swim('tech', sw)); add(1, bike('easy', tueH));
      add(2, run('easy', 8));
      add(3, lift('B'));
      add(4, TESTS[n] ? swim('test', sw, { testM: TESTS[n], key: true }) : swim('tech', sw)); add(4, run('easy', 5));
      add(5, lift('C')); add(5, bike('long', longH, { key: true }));
      add(6, run('long', longRun, { key: true }));
    } else {
      // Base / Build / Peak / Taper layout
      const longH = LONGRIDE[n];
      const rem = Math.max(0.5, bikeH - longH);
      const tueH = rem < 1.25 ? rem : r5(rem * 0.6 * 12, 1) / 12; // nearest 5 min
      const friH = rem - tueH;
      const skipMon = down;
      const monM = skipMon ? 0 : r5(swimM * 0.3, 50);
      const wedM = r5(swimM * (skipMon ? 0.45 : 0.3), 50);
      const friM = r5(swimM - monM - wedM, 50);
      let wedKm = 5, thuKm = 8, longRun;
      if (n === 36) { thuKm = 6; longRun = 11; }
      else if (LONGRUN_MARATHON[n]) { longRun = LONGRUN_MARATHON[n]; }
      else {
        const raw = runKm - wedKm - thuKm - brickKm;
        longRun = Math.min(18, Math.max(8, raw));
        if (raw > 18) wedKm += Math.min(raw - 18, 4);
      }
      const tempoMin = n < 12 ? 15 : 20;
      if (monM) { add(0, swim('tech', monM, heat ? { heat: true } : {})); }
      if (lifts === 3) add(0, lift('C'));
      if (lifts >= 1) add(1, lift('A'));
      add(1, bike('steady', tueH));
      if (n >= 20 && n !== 34) add(2, swim('ow', wedM)); else add(2, swim('steady', wedM));
      add(2, run('easy', wedKm, heat ? { heat: true } : {}));
      add(3, run('tempo', thuKm, { tempoMin }));
      if (lifts >= 2) add(3, lift('B'));
      if (n === 34) add(4, swim('ow', friM, { key: true, nonstopM: 2000 }));
      else if (TESTS[n]) add(4, swim('test', friM, { testM: TESTS[n], key: true }));
      else add(4, swim('long', friM, { key: true }));
      if (friH >= 0.4) add(4, bike('spin', friH, heat ? { heat: true } : {}));
      const longKind = n === 31 ? 'rehearsal' : n === 33 ? 'bigbrick' : n === 30 ? 'race2x30' : 'long';
      add(5, bike(longKind, longH, { key: true }));
      if (brickKm) add(5, run('brick', brickKm));
      add(6, run('long', longRun, { key: true }));
    }
    const out = { n, phase: phaseOf(n), down, days, note: NOTES[n] || '' };
    cache[n] = out;
    return out;
  }

  window.PLAN = { RAW, DOWN, TESTS, NOTES, build, phaseOf, WEEKS: 37 };
})();
