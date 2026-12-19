/* ═══════════════════════════════════════════════════════
   Ten minutes — the lessons
   Each lesson is a handful of small steps. A step says one
   thing, may bring one new piece onto the board ("show"),
   may point at it ("focus"), and may ask for one thing
   ("task"). The board carries over between lessons.
   ═══════════════════════════════════════════════════════ */

const w = (k, t) => `<button class="w" data-w="${k}">${t}</button>`;
const ORIGINS = [
    ['latin', 'Reggaeton & Latin'], ['hiphop', 'Hip-hop & rap'], ['pop', 'Pop'],
    ['rock', 'Rock & indie'], ['house', 'Already into house'], ['none', 'Nowhere in particular']
];

const phrasedStart = info => info.otherStep === null ? null : ((((info.otherStep - info.step) % 128) + 128) % 128) === 0;
const miss = info => {
    const beat = ((((info.otherStep - info.step) % 128) + 128) % 128) / 4;
    return beat < 4 ? 'a beat or two after the one' : beat >= 28 ? 'just before the one' : `in bar ${Math.floor(beat / 4) + 1} of A’s phrase`;
};

/* the bass swap, judged kindly */
function swapWatch(done) {
    const { A, B } = Engine;
    let ta = null, tb = null, fired = false;
    return (id, v) => {
        const t = Engine.now();
        if (id === 'eql-a') { if (v <= -0.6) { if (ta === null) ta = t; } else { ta = null; fired = false; } }
        if (id === 'eql-b') { if (v >= -0.4) { if (tb === null) tb = t; } else { tb = null; fired = false; } }
        if (fired || ta === null || tb === null) return;
        if (!A.playing || !B.playing || A.fader < 0.4 || B.fader < 0.4) return;
        fired = true;
        const gap = Math.abs(ta - tb) / (60 / A.bpm), bt = A.pos((ta + tb) / 2) / 4, near = Math.abs(bt - Math.round(bt / 32) * 32);
        done({ clean: gap <= 4 && near <= 2.5, gap });
    };
}

/* A playing; B in step and on the phrase. If it isn't, the board does it. */
function lineUp(L, o = {}) {
    const { A, B } = Engine;
    if (!A.track || A.override) L.prep(A, 1, { bar: 8 });
    if (!A.playing) A.play();
    if (!B.track) L.prep(B, 2, {});
    B.override = null; B.muted.clear();
    const ph = Engine.phase();
    const waiting = B.playing && (B.startAt || 0) > Engine.now() + 0.3;
    if (!B.playing || waiting || !ph || !ph.phrased || Math.abs(ph.ms) > 25 || Math.abs(ph.bpm) > 0.05) Engine.joinNow(B);
    Board.tempoTo(B); Board.paintDeck(B);
    L.mix(o);
}

const HINT = {
    hat: 'A short “tss” between the kicks.',
    clap: 'On beats two and four.',
    shake: 'Fast and small, sixteen to a bar.',
    bass: 'Low, and never on the kick.',
    metal: 'A metallic clank.',
    chord: 'A short stab of harmony.',
    vox: 'A chopped-up voice.'
};

const LESSONS = [
/* ─────────── 01 ─────────── */
{
    id: 'kick', rail: 'The kick',
    done: 'That’s the floor. Everything else sits on it.',
    bridge: {
        latin: "Same kick as reggaeton. The dembow sits on top of these four beats.",
        hiphop: "In hip-hop the snare leads. Here the kick does.",
        pop: "Most pop borrows this kick. Here it never stops.",
        rock: "Think disco bass drum, minus the fills.",
        house: "You know this one. Tap anyway.",
        none: "If you’ve ever nodded along to a song, you can do this."
    },
    setup(L) { L.prep(Engine.A, 1, { override: () => ['kick'] }); },
    steps: [
        { t: 'This is a record.', s: 'Press play.', focus: ['#deck-a .t-play', 'Play', 'left'], show: ['play-a'],
          task: L => L.on('frame', () => Engine.A.playing && L.pass('Playing.')) },
        { t: 'That thump is the kick drum.', s: 'One on every beat. Everything else hangs off it.' },
        { t: 'Tap along.', s: 'On the pad or the space bar.',
          task(L) {
              const A = Engine.A, dots = L.dots(8); let prev = null, n = 0;
              if (!A.playing) A.play();
              L.pad('Tap', e => {
                  const t = Engine.clock(e.timeStamp || performance.now()), b = A.pos(t) / 4, off = b - Math.round(b), per = 60 / A.bpm;
                  if (prev && Math.abs((t - prev.t) - per) / per < 0.2 && Math.abs(off - prev.off) < 0.13) n++;
                  else { if (prev && t - prev.t < per * 0.7) L.say('One tap for each thump.'); else if (n > 2) L.say('Lost it for a moment. It hasn’t gone anywhere.'); n = 1; }
                  prev = { t, off }; dots.set(n);
                  if (n >= 3 && n < 8) L.say('');
                  if (n === 8) { Board.hear('kick', true); L.pass('Eight in a row.'); }
              });
          } },
        { t: L => `${Engine.A.shown.toFixed(0)} beats a minute.`, s: 'That’s the tempo. Tech house sits between about 124 and 130.',
          show: ['bpm-a'], focus: ['#deck-a .bpm', 'Tempo'] }
    ]
},
/* ─────────── 02 ─────────── */
{
    id: 'parts', rail: 'The parts',
    done: 'Seven parts. Once you can name them, you’ll hear them everywhere.',
    bridge: {
        latin: "Like a reggaeton beat: a few parts, each with one job.",
        hiphop: "Like opening a beat in a sampler: parts, not a song.",
        pop: "Pop puts the voice first. Here every part counts the same.",
        rock: "Like a band where everyone plays one riff.",
        house: "The hat and the shaker are the pair people mix up.",
        none: "Most clubbers could name two of these."
    },
    setup(L) {
        const A = Engine.A, S = L.state;
        S.in = []; S.pending = null; S.at = 1e9;
        L.prep(A, 1, { override: bar => ['kick', ...S.in, ...(S.pending && bar >= S.at ? [S.pending] : [])] });
        Board.hear('kick', true);
    },
    steps: [
        { t: 'A record is a few parts stacked up.', s: 'This row shows the ones you can name. One so far.', show: ['stems-a'], focus: ['#deck-a .stems', 'Parts', 'left'] },
        { t: 'Parts will come in one at a time.', s: 'Say what you hear.',
          task(L) {
              const A = Engine.A, S = L.state, order = ['hat', 'clap', 'shake', 'bass', 'metal', 'chord', 'vox'];
              S.in = []; Board.heard.clear(); Board.hear('kick', true);
              const dots = L.dots(7), box = L.box('chips');
              const queue = () => { S.pending = order.find(k => !S.in.includes(k)); S.at = Math.floor(A.pos() / 16) + 2; S.asked = false; box.innerHTML = ''; };
              if (!A.playing) A.play();
              queue(); L.say('Listen…');
              L.on('frame', () => {
                  if (!A.playing || !S.pending || S.asked || Math.floor(A.pos() / 16) < S.at) return;
                  S.asked = true; L.say('What just came in?');
                  const rest = order.filter(k => !S.in.includes(k) && k !== S.pending).sort(() => Math.random() - 0.5).slice(0, 2);
                  box.innerHTML = [S.pending, ...rest].sort(() => Math.random() - 0.5).map(k => `<button class="chip" data-k="${k}">${Engine.NAMES[k]}</button>`).join('');
              });
              box.addEventListener('click', e => {
                  const b = e.target.closest('[data-k]'); if (!b) return;
                  if (b.dataset.k !== S.pending) { b.disabled = true; L.say(`Not that. ${HINT[S.pending]}`); return; }
                  S.in.push(S.pending); Board.hear(S.pending); dots.set(S.in.length);
                  L.say(`<strong>${Engine.NAMES[S.pending]}.</strong> ${HINT[S.pending]}`);
                  if (S.in.length === order.length) { S.pending = null; box.innerHTML = ''; L.pass('All seven.'); } else queue();
              });
          } },
        { t: 'Tap a part to mute it.', s: 'Tap it again to bring it back.',
          task(L) {
              const A = Engine.A; A.override = null; if (!A.playing) A.play();
              let n = 0; L.on('press', id => { if (id === 'stem-a' && ++n >= 2) L.pass('Mixing, in miniature.'); });
          } }
    ]
},
/* ─────────── 03 ─────────── */
{
    id: 'phrase', rail: 'The phrase',
    done: 'That’s the one. Most of what a DJ does happens there.',
    bridge: {
        latin: "Reggaeton is built in blocks of eight too.",
        hiphop: "A verse is sixteen bars, a hook eight. Same maths.",
        pop: "Pop changes every eight bars too.",
        rock: "Riff, riff, riff, change. Same thing, stricter.",
        house: "This is what makes a blend sound planned.",
        none: "Counting is what turns a loop into a structure."
    },
    setup(L) { L.prep(Engine.A, 1); Engine.A.play(); },
    steps: [
        { t: 'Four beats make a bar.', s: 'The dots count them.', show: ['beats'], focus: ['#deck-a .beats', 'Beats', 'left'] },
        { t: 'Eight bars make a phrase.', s: 'About fifteen seconds. Parts come and go on its first beat, which DJs call <strong>the one</strong>.' },
        { t: 'Tap when a new phrase starts.', s: 'Count to eight bars in your head. Get three in a row.',
          task(L) {
              const A = Engine.A, dots = L.dots(3); let n = 0, last = -1;
              if (!A.playing) A.play();
              L.pad('One', e => {
                  const bars = A.pos(Engine.clock(e.timeStamp || performance.now())) / 16, near = Math.round(bars / 8) * 8, d = (bars - near) * 4;
                  if (near >= 8 && Math.abs(d) <= 1.3) { if (near === last) return; last = near; n++; dots.set(n); L.say(n < 3 ? 'Yes.' : ''); if (n === 3) L.pass('Three in a row.'); }
                  else { n = 0; dots.set(0); const b = Math.floor(bars) % 8 + 1; L.say(b === 1 ? 'That was a new bar, not a new phrase.' : `That was bar ${b} of 8.`); }
              });
          } },
        { t: 'Now the board counts for you.', s: 'The eighth bar glows just before the one. The strip on top is the whole record.',
          show: ['bars', 'map'], focus: ['#deck-a .bars', 'Bars', 'left'] }
    ]
},
/* ─────────── 04 ─────────── */
{
    id: 'tempo', rail: 'Tempo',
    done: 'That’s beatmatching. It used to take people a whole summer.',
    bridge: {
        latin: "Reggaeton tracks often share a tempo. Here you match them by hand.",
        hiphop: "Early hip-hop DJs did this with two copies of one break.",
        pop: "Every smooth DJ set you’ve heard did this, over and over.",
        rock: "Two drummers finding each other. B always gives way.",
        house: "Sync comes later. Do it by hand once first.",
        none: "You can’t hear a number, but you can hear a clash."
    },
    setup(L) {
        const { A, B } = Engine;
        if (!A.track || A.override) L.prep(A, 1, { bar: 16 });
        L.prep(B, 2, { bar: 16, bpm: 122.8, mute: ['bass', 'vox', 'chord', 'metal'] });
    },
    steps: [
        { t: 'A second record.', s: 'Play it. Just drums for now, and slower than A.', show: ['deck-b'], focus: ['#deck-b .t-play', 'Play', 'right'],
          task(L) { if (!Engine.A.playing) Engine.A.play(); L.on('frame', () => Engine.B.playing && Engine.A.playing && L.pass('')); } },
        { t: 'Hear the kicks clash?', s: 'Push B’s tempo up until the two numbers match.',
          show: ['bpm-b', 'tempo-b'], focus: ['#tmp-b', 'Tempo'],
          task(L) {
              const { A, B } = Engine;
              L.on('frame', () => {
                  const g = B.shown - A.shown;
                  if (Math.abs(g) < 0.05) L.pass('Same speed.');
                  else L.say(`${Math.abs(g).toFixed(2)} BPM ${g < 0 ? 'slower' : 'faster'} than A.`);
              });
          } },
        { t: 'Same speed, not quite in step.', s: 'Hold an arrow until the dot sits in the middle.',
          show: ['nudge-b', 'phase'], focus: ['#deck-b .nudge', 'Nudge', 'below'],
          task(L) {
              const { A } = Engine; let hold = 0, last = 0;
              L.on('frame', (now, ph) => {
                  const dt = Math.min(0.1, now - last); last = now;
                  const ok = ph && Math.abs(ph.ms) < 20 && Math.abs(ph.bpm) < 0.05;
                  hold = ok ? hold + dt : 0;
                  L.say(!ph ? 'Both records need to be playing.' : Math.abs(ph.bpm) >= 0.05 ? 'The speeds have drifted apart. Check the tempo.' : ok ? 'One kick, not two. Hold it…' : `${Math.abs(Math.round(ph.ms))} ms ${ph.ms > 0 ? 'behind: nudge forward ›' : 'ahead: nudge back ‹'}`);
                  if (hold >= 16 * 60 / A.bpm) L.pass('In step.');
              });
          } }
    ]
},
/* ─────────── 05 ─────────── */
{
    id: 'one', rail: 'The one',
    done: 'On the one. Now both records change at the same moment.',
    bridge: {
        latin: "Like the beat dropping back in after a break.",
        hiphop: "Like a verse coming in after the intro.",
        pop: "Like a chorus. It never starts mid-bar.",
        rock: "Like coming back in after a fill.",
        house: "Any phrase works. Picking which is taste.",
        none: "Good timing is mostly good manners."
    },
    setup(L) {
        const { A, B } = Engine;
        if (!A.track || A.override) L.prep(A, 1, { bar: 8 });
        if (!B.track) L.prep(B, 2, {});
        B.rate = A.shown / B.track.bpm; B.muted.clear(); B.muted.add('bass'); Board.paintDeck(B);
    },
    steps: [
        { t: 'Cue sends B back to the start.', s: 'Press it.', show: ['cue-b'], focus: ['#deck-b .t-cue', 'Cue', 'below'],
          task(L) { if (!Engine.A.playing) Engine.A.play(); L.on('frame', () => !Engine.B.playing && Engine.B.step === Engine.B.cue && L.pass('Ready at the start.')); } },
        { t: 'Start B on the one.', s: 'When A’s eighth bar glows, press play as it ends.',
          focus: ['#deck-a .bars', 'A’s bars', 'left'],
          task(L) {
              const B = Engine.B; if (!Engine.A.playing) Engine.A.play();
              L.on('start', (D, info) => {
                  if (D !== B) return;
                  const ok = phrasedStart(info);
                  if (ok) L.pass('On the one.');
                  else L.say(ok === null ? 'Start A first.' : `That was ${miss(info)}. Press Cue and try the next one.`);
              });
          } }
    ]
},
/* ─────────── 06 ─────────── */
{
    id: 'faders', rail: 'Faders',
    done: 'Two records, one room. The bass is still crowded. That’s next.',
    bridge: {
        latin: "Reggaeton sets often cut. House DJs blend instead.",
        hiphop: "Hip-hop DJs cut. House DJs blend, often for a minute.",
        pop: "A crossfade, but you choose when and how long.",
        rock: "A second band quietly taking over the stage.",
        house: "Blends of two or three phrases are normal.",
        none: "Slow is the trick."
    },
    setup(L) { lineUp(L, { a: { fader: 1 }, b: { fader: 0 } }); },
    steps: [
        { t: 'B is playing, but its fader is down.', s: 'The fader sets how loud a record is in the room.',
          show: ['fader'], focus: ['#vol-b', 'Volume', 'right'] },
        { t: 'Bring B up slowly.', s: 'Over about four bars.', focus: ['#vol-b', ''],
          task(L) {
              let from = null;
              L.on('input', (id, v) => {
                  if (id !== 'vol-b') return;
                  if (v <= 0.12) { from = null; return; }
                  if (from === null) from = Engine.now();
                  if (v >= 0.9) {
                      const bars = (Engine.now() - from) / (240 / Engine.A.bpm);
                      if (bars >= 3.5) L.pass('Nice and slow.');
                      else L.say('Too quick. Pull it down and try again, slower.');
                  }
              });
          } },
        { t: 'Hear the two basslines crowd each other?', s: 'Take A down. Fixing that is next.', focus: ['#vol-a', ''],
          task(L) { L.on('input', (id, v) => id === 'vol-a' && v <= 0.08 && L.pass('B has the room.')); } }
    ]
},
/* ─────────── 07 ─────────── */
{
    id: 'swap', rail: 'Bass swap',
    done: 'One bassline at a time. That swap is most of tech house mixing.',
    bridge: {
        latin: "Like two tracks with heavy 808s: one at a time.",
        hiphop: "Two 808s at once sound like mud. Same rule.",
        pop: "The low end can only have one owner.",
        rock: "Two bass players, one amp.",
        house: "Some swap a beat early. On the one is fine for now.",
        none: "Ears forgive a lot up top. Not down low."
    },
    setup(L) { lineUp(L, { a: { fader: 1, low: 0 }, b: { fader: 1, low: -1 } }); },
    steps: [
        { t: 'One bassline at a time.', s: 'These are the low knobs. B’s is down, so its bass is out.',
          show: ['eq-low'], focus: ['#eql-b', 'Low', 'right'] },
        { t: 'Swap them on the next one.', s: 'A’s low down, B’s back to the middle, at the same time.', focus: ['#deck-a .bars', 'Wait for the one', 'left'],
          task(L) {
              const watch = swapWatch(r => {
                  L.line = r.clean ? 'Clean swap, right on the one.' : null;
                  L.pass(r.clean ? 'Clean.' : r.gap > 4 ? 'Swapped, a little slowly.' : 'Swapped, a little off the one. Still works.');
              });
              L.on('input', (id, v) => (id === 'eql-a' || id === 'eql-b') && watch(id, v));
          } },
        { t: 'Now let A go.', s: 'Fader all the way down.', focus: ['#vol-a', ''],
          task(L) { L.on('input', (id, v) => id === 'vol-a' && v <= 0.08 && L.pass('')); } }
    ]
},
/* ─────────── 08 ─────────── */
{
    id: 'colour', rail: 'Colour',
    done: 'That’s the whole mixer. Most of the time, leave it alone.',
    bridge: {
        latin: "That underwater sound is a classic build-up trick.",
        hiphop: "Like a beat dropping to just bass before the hook.",
        pop: "The “song from the next room” effect.",
        rock: "Like a wah pedal left in one spot.",
        house: "Filters are seasoning. Don’t overdo it.",
        none: "None of this is required. Use it when it sounds good."
    },
    setup(L) { const { A, B } = Engine; B.stop(); L.prep(A, 0, { bar: 40 }); L.mix({ b: { fader: 0 } }); A.play(); },
    steps: [
        { t: 'The filter.', s: 'Left sounds underwater, right sounds thin. Try both.',
          show: ['filter'], focus: ['#flt-a', 'Filter', 'left'],
          task(L) { let l = 0, r = 0; L.on('input', (id, v) => { if (id !== 'flt-a') return; if (v <= -0.5) l = 1; if (v >= 0.5) r = 1; if (l && r) L.pass('Both ways.'); }); } },
        { t: 'High and mid work like low.', s: 'Cut A’s highs and the hats disappear. Double-click a knob to reset it.',
          show: ['eq-mh'], focus: ['#eqh-a', 'High', 'left'],
          task(L) { L.on('input', (id, v) => id === 'eqh-a' && v <= -0.9 && L.pass('Gone.')); } }
    ]
},
/* ─────────── 09 ─────────── */
{
    id: 'mix', rail: 'The mix',
    done: 'That’s a mix. Borges wrote about a man who copied a book word for word and made it new. Same idea.',
    bridge: {
        latin: "B is the dembow one. Same kick underneath.",
        hiphop: "Try going slow, once, on purpose.",
        pop: "This was a sentence ten minutes ago.",
        rock: "No two mixes come out the same.",
        house: "Thirty-two bars of both is a good length.",
        none: "If it goes wrong, it’s a trainwreck. Everyone has had one."
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 72 }); L.prep(B, 2, { bpm: 123.4, fader: 0 });
        Board.setControl('xf', 0);
    },
    steps: [
        { t: 'The crossfader.', s: 'Most house DJs leave it in the middle. You can too.',
          show: ['xfader'], focus: ['#xf', 'Crossfader', 'below'] },
        { t: 'Your first mix.', s: 'A has about a minute left. One step at a time.',
          task(L) {
              const { A, B } = Engine;
              if (!A.playing) A.play();
              const seq = L.state.seq = L.seq(['Match B’s tempo to A’s.', 'Start B on the one.', 'Bring B up, its low turned down.', 'Swap the basslines on a phrase.', 'Take A out.']);
              const watch = swapWatch(r => { if (seq.at === 3) { L.line = r.clean ? null : 'That’s a mix. A bit rough at the swap, like everyone’s first.'; seq.next(); } });
              L.on('frame', () => { if (seq.at === 0 && Math.abs(B.shown - A.shown) < 0.05) seq.next(); });
              L.on('start', (D, info) => {
                  if (D !== B) return;
                  if (seq.at === 0) { L.say('Match the tempo first. Press Cue on B.'); return; }
                  if (seq.at !== 1) return;
                  const ok = phrasedStart(info);
                  if (ok) seq.next(); else L.say(ok === null ? 'Play A first.' : `That was ${miss(info)}. Cue B and wait for the one.`);
              });
              L.on('input', (id, v) => {
                  if (seq.at === 2 && id === 'vol-b' && v >= 0.7) { if (B.eq.low <= -0.6) seq.next(); else L.say('Turn its low down first.'); }
                  if (id === 'eql-a' || id === 'eql-b') watch(id, v);
                  if (seq.at === 4 && id === 'vol-a' && v <= 0.08) seq.next();
              });
              L.on('stop', (D, ended) => { if (D === A && ended && seq.at === 4) seq.next(); });
          } }
    ]
},
/* ─────────── 10 ─────────── */
{
    id: 'set', rail: 'Ten minutes',
    done: 'That’s a set. You can be left alone with two decks now.',
    bridge: {
        latin: "“Terraza” is the dembow one. Try it in the middle.",
        hiphop: "Ten minutes is about three records.",
        pop: "About three songs’ worth.",
        rock: "Like a short set where the songs never stop.",
        house: "About how long people give a DJ before deciding.",
        none: "Nobody’s listening. Perfect for a first set."
    },
    setup(L) { const { A, B } = Engine; L.prep(A, 0, {}); L.prep(B, 1, { fader: 0 }); },
    steps: [
        { t: 'That’s everything.', s: 'Four records in the crate, and Sync, which matches tempo for you in one press.',
          show: ['crate', 'sync', 'tempo-a', 'nudge-a', 'cue-a', 'stems-b'] },
        { t: 'Play for ten minutes.', s: 'The clock starts with the first record. Tips will help if you get stuck.',
          task(L) {
              const { A, B } = Engine;
              Helper(L);
              const box = L.box('set');
              box.innerHTML = '<span class="clock">10:00</span><span class="log">Mixes <b data-l="mix">0</b> · On the phrase <b data-l="ph">0</b> · Silence <b data-l="sil">0s</b></span>';
              const S = { left: 600, mix: 0, ph: 0, sil: 0, on: false, last: 0, entering: null };
              const put = (k, v) => box.querySelector(`[data-l="${k}"]`).textContent = v;
              L.on('start', (D, info) => { if (!S.on) L.say('The clock is running.'); S.on = true; if (phrasedStart(info)) put('ph', ++S.ph); if (info.otherStep !== null) S.entering = D; });
              L.on('frame', now => {
                  const dt = Math.min(0.1, now - S.last); S.last = now;
                  if (!S.on || S.left <= 0) return;
                  if (![A, B].some(D => D.playing && D.fader > 0.1 && D.xf > 0.1)) put('sil', Math.round(S.sil += dt) + 's');
                  S.left -= dt;
                  const m = Math.max(0, Math.ceil(S.left));
                  box.querySelector('.clock').textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
                  const E = S.entering, O = E === A ? B : A;
                  if (E && E.playing && E.fader >= 0.7 && (!O.playing || O.fader <= 0.1)) { put('mix', ++S.mix); S.entering = null; }
                  if (S.left <= 0) {
                      L.line = `Ten minutes. ${S.mix} mix${S.mix === 1 ? '' : 'es'}, ${S.ph} on the phrase, ${S.sil < 3 ? 'no silence' : Math.round(S.sil) + 's of silence'}. That’s a set.`;
                      L.pass('Time.');
                  }
              });
          } }
    ]
}
];
