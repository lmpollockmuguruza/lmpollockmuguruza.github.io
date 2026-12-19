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
    if (!B.playing || !ph || !ph.phrased || Math.abs(ph.ms) > 25 || Math.abs(ph.bpm) > 0.05) { B.toCue(); B.cue = 0; B.step = 0; Engine.startOnPhrase(B); }
    Board.tempoTo(B); Board.paintDeck(B);
    L.mix(o);
}

const HINT = {
    hat: 'A short <em>tss</em>, exactly halfway between the kicks.',
    clap: 'On beats two and four, like a room full of hands.',
    shake: 'Small and fast, sixteen to the bar, slightly lopsided. That lopsidedness is the swing.',
    bass: 'Low and rubbery, never on the kick.',
    metal: 'A clank, like someone tuning a radiator.',
    chord: 'A short stab of harmony, the only part with an opinion about how you feel.',
    vox: 'A fragment of a person: one syllable, cut until it’s a drum with a throat.'
};

const LESSONS = [
/* ─────────── 01 ─────────── */
{
    id: 'kick', rail: 'The kick',
    done: 'You found the floor. Everything else in this music is built on it.',
    bridge: {
        latin: 'You already know this kick. The dembow sits on the same four beats; everything that makes it reggaeton happens around them.',
        hiphop: 'Hip-hop drums lean back and the snare does the talking. Here the kick stands upright and does all of it.',
        pop: 'Most pop since the seventies has borrowed this kick. Here nobody gives it back.',
        rock: 'The bass drum from a disco song, played by a drummer who never tires and has no interest in fills.',
        house: 'You know this already. Tap anyway: you’re calibrating, not learning.',
        none: 'If you’ve ever nodded along without meaning to, you’ve done this part.'
    },
    setup(L) { L.prep(Engine.A, 1, { override: () => ['kick'] }); },
    steps: [
        { t: 'This is a record.', s: 'The button underneath plays it.', focus: ['#deck-a .t-play', 'Play', 'left'], show: ['play-a'],
          task: L => L.on('frame', () => Engine.A.playing && L.pass('Playing.')) },
        { t: 'That thump is the kick drum.', s: 'One on every beat, four to a bar, for hours. It’s the floor everyone stands on.' },
        { t: 'Tap along with it.', s: 'On the pad, or the space bar. Don’t think about it; your foot already knows how.',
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
        { t: L => `${Engine.A.shown.toFixed(0)} beats a minute.`, s: 'That number is the record’s tempo: about the pace of a brisk walk through a city you like.',
          show: ['bpm-a'], focus: ['#deck-a .bpm', 'Tempo'] }
    ]
},
/* ─────────── 02 ─────────── */
{
    id: 'parts', rail: 'The parts',
    done: 'Seven parts. Most people dance to these for years without telling them apart. Now you can’t not hear them.',
    bridge: {
        latin: 'Same idea as a reggaeton beat: a few parts, each with one job. The bass dodges the kick the way a tumbao does.',
        hiphop: 'If you’ve opened a beat in a sampler, this is the same pleasure: parts, not a song.',
        pop: 'In pop the voice is the point. Here it’s closer to a band where nobody sings for long.',
        rock: 'A band that only plays the riff, each player allowed one idea.',
        house: 'The interesting pair is the hat and the shaker, which people mix up for years.',
        none: 'Most people in a club could hear all seven and name two.'
    },
    setup(L) {
        const A = Engine.A, S = L.state;
        S.in = []; S.pending = null; S.at = 1e9;
        L.prep(A, 1, { override: bar => ['kick', ...S.in, ...(S.pending && bar >= S.at ? [S.pending] : [])] });
        Board.hear('kick', true);
    },
    steps: [
        { t: 'A record is a handful of parts, stacked.', s: 'This row lists the parts you can name. So far, one.', show: ['stems-a'], focus: ['#deck-a .stems', 'Parts', 'left'] },
        { t: 'Something new will come in every few bars.', s: 'When it does, say what it is.',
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
        { t: 'Tap a part to silence it.', s: 'Tap it again to bring it back. Software that splits finished records into parts like this is only a few years old.',
          task(L) {
              const A = Engine.A; A.override = null; if (!A.playing) A.play();
              let n = 0; L.on('press', id => { if (id === 'stem-a' && ++n >= 2) L.pass('That’s mixing, in miniature.'); });
          } }
    ]
},
/* ─────────── 03 ─────────── */
{
    id: 'phrase', rail: 'The phrase',
    done: 'Borges wrote about Funes, who remembered every leaf on every tree and could barely think. You don’t need every bar. Just the one.',
    bridge: {
        latin: 'Reggaeton is built in the same blocks of eight. You’ve counted phrases for years, just without numbers.',
        hiphop: 'A verse is sixteen bars, a hook eight. Same arithmetic.',
        pop: 'Pop turns over every eight bars too. Here nobody sings to tell you.',
        rock: 'The riff goes round, then something changes. This music is just stricter about it.',
        house: 'The skill that separates a good blend from a lucky one.',
        none: 'Counting is the moment music stops being weather and becomes architecture.'
    },
    setup(L) { L.prep(Engine.A, 1); Engine.A.play(); },
    steps: [
        { t: 'Four beats make a bar.', s: 'The dots count them. The white mark on the record passes the top on every first beat.', show: ['beats'], focus: ['#deck-a .beats', 'Beats', 'left'] },
        { t: 'Eight bars make a phrase.', s: 'Thirty-two beats, about fifteen seconds. Parts arrive and leave on its first beat. DJs call that beat <strong>the one</strong>.' },
        { t: 'Tap when a new phrase begins.', s: 'Count the bars to eight in your head. Three in a row.',
          task(L) {
              const A = Engine.A, dots = L.dots(3); let n = 0, last = -1;
              if (!A.playing) A.play();
              L.pad('One', e => {
                  const bars = A.pos(Engine.clock(e.timeStamp || performance.now())) / 16, near = Math.round(bars / 8) * 8, d = (bars - near) * 4;
                  if (near >= 8 && Math.abs(d) <= 1.3) { if (near === last) return; last = near; n++; dots.set(n); L.say(n < 3 ? 'Yes.' : ''); if (n === 3) L.pass('Counting like a drummer.'); }
                  else { n = 0; dots.set(0); const b = Math.floor(bars) % 8 + 1; L.say(b === 1 ? 'That was a new bar, not a new phrase.' : `That was bar ${b} of 8.`); }
              });
          } },
        { t: 'Now the board counts with you.', s: 'Bars fill to eight and the last one glows before the one. The strip above is the whole record, a block per phrase.',
          show: ['bars', 'map'], focus: ['#deck-a .bars', 'Bars', 'left'] }
    ]
},
/* ─────────── 04 ─────────── */
{
    id: 'tempo', rail: 'Tempo',
    done: 'That’s beatmatching. People used to spend a summer learning it on turntables. You did it before the kettle boiled.',
    bridge: {
        latin: 'Reggaeton barely changes speed, so tracks often line up on their own. Tech house moves about, and DJs line it up by hand.',
        hiphop: 'The first hip-hop DJs did this with two copies of the same break. Same skill, longer records.',
        pop: 'Every seamless DJ set you’ve heard was this, done well, dozens of times.',
        rock: 'Two drummers finding each other at a jam. One has to give way; here it’s always B.',
        house: 'Sync exists, and you’ll get it later. Do it once by hand, so you know when Sync is wrong.',
        none: 'Nobody hears tempo as a number. Everyone hears two things falling down the stairs.'
    },
    setup(L) {
        const { A, B } = Engine;
        if (!A.track || A.override) L.prep(A, 1, { bar: 16 });
        L.prep(B, 2, { bar: 16, bpm: 122.8, mute: ['bass', 'vox', 'chord', 'metal'] });
    },
    steps: [
        { t: 'A second record.', s: 'Only its drums, so you can hear what happens. Play it.', show: ['deck-b'], focus: ['#deck-b .t-play', 'Play', 'right'],
          task(L) { if (!Engine.A.playing) Engine.A.play(); L.on('frame', () => Engine.B.playing && Engine.A.playing && L.pass('')); } },
        { t: 'Hear the gallop?', s: 'Two kicks that don’t agree. Push B’s tempo up until its number matches A’s. Shift makes fine moves.',
          show: ['bpm-b', 'tempo-b'], focus: ['#tmp-b', 'Tempo'],
          task(L) {
              const { A, B } = Engine;
              L.on('frame', () => {
                  const g = B.shown - A.shown;
                  if (Math.abs(g) < 0.05) L.pass('Same speed.');
                  else L.say(`${Math.abs(g).toFixed(2)} BPM ${g < 0 ? 'slower' : 'faster'} than A.`);
              });
          } },
        { t: 'Same speed, not yet in step.', s: 'Hold the arrows, or push the record round, until the dot sits in the middle.',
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
    done: 'Borges imagined a point in a Buenos Aires cellar that held every other point. For the next thirty-two beats, that’s what you just pressed.',
    bridge: {
        latin: 'The instinct you have for when the beat comes back after a break: half a bar late and the floor notices first.',
        hiphop: 'Like a verse coming in after the intro. On the one, or everybody hears it.',
        pop: 'Like a chorus. It never arrives in bar three.',
        rock: 'Like coming back in after a fill. Not on the fill.',
        house: 'Any phrase will do. Choosing which is where taste begins.',
        none: 'Timing is mostly good manners towards the people dancing.'
    },
    setup(L) {
        const { A, B } = Engine;
        if (!A.track || A.override) L.prep(A, 1, { bar: 8 });
        if (!B.track) L.prep(B, 2, {});
        B.rate = A.shown / B.track.bpm; B.muted.clear(); B.muted.add('bass'); Board.paintDeck(B);
    },
    steps: [
        { t: 'Cue takes B back to its first beat, and waits.', s: 'Press it.', show: ['cue-b'], focus: ['#deck-b .t-cue', 'Cue', 'below'],
          task(L) { if (!Engine.A.playing) Engine.A.play(); L.on('frame', () => !Engine.B.playing && Engine.B.step === Engine.B.cue && L.pass('Waiting at the first beat.')); } },
        { t: 'Start B on the one.', s: 'Watch A’s bars. When the eighth glows, get ready; press play as it ends. The board rounds you to the nearest beat.',
          focus: ['#deck-a .bars', 'A’s bars', 'left'],
          task(L) {
              const B = Engine.B; if (!Engine.A.playing) Engine.A.play();
              L.on('start', (D, info) => {
                  if (D !== B) return;
                  const ok = phrasedStart(info);
                  if (ok) L.pass('On the one. Their changes will land together now.');
                  else L.say(ok === null ? 'Start A first.' : `That was ${miss(info)}. Press Cue, and catch the next one.`);
              });
          } }
    ]
},
/* ─────────── 06 ─────────── */
{
    id: 'faders', rail: 'Faders',
    done: 'Two records, one room, and nobody saw the join. Except the bass, which is next.',
    bridge: {
        latin: 'Reggaeton sets often cut straight from song to song. House DJs blend, long enough that you can’t say where one ended.',
        hiphop: 'Hip-hop DJs cut and scratch between records; house DJs blend, sometimes for a minute or more. Both are right.',
        pop: 'Like a crossfade on a playlist, except you decide when, and how long.',
        rock: 'A second band starting quietly behind the first, then taking the stage.',
        house: 'Long blends are a tech house signature. Two or three phrases of both is normal.',
        none: 'The room should notice the new record about thirty seconds after it arrived.'
    },
    setup(L) { lineUp(L, { a: { fader: 1 }, b: { fader: 0 } }); },
    steps: [
        { t: 'B is playing, in step and on the phrase.', s: 'Its fader is down, so nobody can hear it. The fader is how loud a record is in the room.',
          show: ['fader'], focus: ['#vol-b', 'Volume', 'right'] },
        { t: 'Bring B up slowly, over a phrase.', s: 'The way you’d turn up a light where someone is asleep.', focus: ['#vol-b', ''],
          task(L) {
              let from = null;
              L.on('input', (id, v) => {
                  if (id !== 'vol-b') return;
                  if (v <= 0.12) { from = null; return; }
                  if (from === null) from = Engine.now();
                  if (v >= 0.9) {
                      const bars = (Engine.now() - from) / (240 / Engine.A.bpm);
                      if (bars >= 3.5) L.pass('Slowly enough.');
                      else L.say('More door slam than dimmer. Pull it down and try over a phrase.');
                  }
              });
          } },
        { t: 'Two basslines, one room. Hear them crowd?', s: 'Take A down now. The crowding is the next lesson.', focus: ['#vol-a', ''],
          task(L) { L.on('input', (id, v) => id === 'vol-a' && v <= 0.08 && L.pass('B has the room.')); } }
    ]
},
/* ─────────── 07 ─────────── */
{
    id: 'swap', rail: 'Bass swap',
    done: 'One bassline at a time. That swap is most of what tech house mixing is.',
    bridge: {
        latin: 'Same rule as two tracks with heavy 808s: one at a time, or the speakers become a car alarm.',
        hiphop: 'You know what two 808s on top of each other sound like. Same rule.',
        pop: 'In mixing-desk terms, the low end gets one owner.',
        rock: 'Two bass players, one amp. Someone puts theirs down.',
        house: 'People argue about swapping on the one or a beat early. On the one, for now.',
        none: 'Ears forgive almost anything up top. Down low they forgive nothing.'
    },
    setup(L) { lineUp(L, { a: { fader: 1, low: 0 }, b: { fader: 1, low: -1 } }); },
    steps: [
        { t: 'Both records are up. Only one bass is in the room.', s: 'These are the low knobs. B’s is turned right down, so its bassline is out.',
          show: ['eq-low'], focus: ['#eql-b', 'Low', 'right'] },
        { t: 'On the next one, swap them.', s: 'A’s low all the way down, B’s back to the middle. Both hands, same moment.', focus: ['#deck-a .bars', 'Wait for the one', 'left'],
          task(L) {
              const watch = swapWatch(r => {
                  L.line = r.clean ? 'Clean swap. The room felt that as a decision, not a leak.' : null;
                  L.pass(r.clean ? 'Clean.' : r.gap > 4 ? 'Swapped, though the two moves were a little apart.' : 'Swapped, a little off the phrase. Still works.');
              });
              L.on('input', (id, v) => (id === 'eql-a' || id === 'eql-b') && watch(id, v));
          } },
        { t: 'Now let A go.', s: 'Its fader, all the way down.', focus: ['#vol-a', ''],
          task(L) { L.on('input', (id, v) => id === 'vol-a' && v <= 0.08 && L.pass('')); } }
    ]
},
/* ─────────── 08 ─────────── */
{
    id: 'colour', rail: 'Colour',
    done: 'That’s the whole mixer. Most of it, most of the time, should be left alone. The restraint is the skill.',
    bridge: {
        latin: 'That underwater sound is the one producers love just before a drop. Now it’s yours.',
        hiphop: 'Like a beat cutting to just the low end before the hook comes back.',
        pop: 'Every song that sounds like it’s playing next door just before the chorus.',
        rock: 'A wah pedal someone left in one position.',
        house: 'Filters are seasoning. A set that’s all filter is a meal that’s all salt.',
        none: 'None of this is compulsory. Taste starts where the rules run out.'
    },
    setup(L) { const { A, B } = Engine; B.stop(); L.prep(A, 0, { bar: 40 }); L.mix({ b: { fader: 0 } }); A.play(); },
    steps: [
        { t: 'The filter.', s: 'Turn it left and the record goes underwater. Turn it right and it thins to a rattle. Try both.',
          show: ['filter'], focus: ['#flt-a', 'Filter', 'left'],
          task(L) { let l = 0, r = 0; L.on('input', (id, v) => { if (id !== 'flt-a') return; if (v <= -0.5) l = 1; if (v >= 0.5) r = 1; if (l && r) L.pass('Both ways.'); }); } },
        { t: 'High and mid work like low.', s: 'Take A’s highs out and the hats vanish. Double-click any knob to send it home.',
          show: ['eq-mh'], focus: ['#eqh-a', 'High', 'left'],
          task(L) { L.on('input', (id, v) => id === 'eqh-a' && v <= -0.9 && L.pass('Gone.')); } }
    ]
},
/* ─────────── 09 ─────────── */
{
    id: 'mix', rail: 'The mix',
    done: 'That’s a mix. Borges wrote about a man who rewrote Don Quixote word for word and made a different book. A DJ does that nightly: the record is the same; the one before it isn’t.',
    bridge: {
        latin: 'B is the dembow record. Same four kicks underneath, a different conversation on top.',
        hiphop: 'People who come from hip-hop tend to cut fast. Try slow, once, on purpose.',
        pop: 'Ten minutes ago this was a sentence. Now it’s something your hands do.',
        rock: 'Nobody plays a mix the same way twice. That isn’t a flaw.',
        house: 'Thirty-two bars of both is a good, unshowy length.',
        none: 'If it goes wrong, that’s a trainwreck, and everyone you admire has had one in public.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 72 }); L.prep(B, 2, { bpm: 123.4, fader: 0 });
        Board.setControl('xf', 0);
    },
    steps: [
        { t: 'One last control: the crossfader.', s: 'Most house DJs leave it in the middle and mix on the faders. So can you.',
          show: ['xfader'], focus: ['#xf', 'Crossfader', 'below'] },
        { t: 'Your first mix.', s: 'A has about a minute left. One thing at a time.',
          task(L) {
              const { A, B } = Engine;
              if (!A.playing) A.play();
              const seq = L.state.seq = L.seq(['Match B’s tempo to A’s.', 'Start B on the one.', 'Bring B up, its low turned down.', 'Swap the basslines on a phrase.', 'Take A out.']);
              const watch = swapWatch(r => { if (seq.at === 3) { L.line = r.clean ? null : 'That’s a mix, a little rough at the swap, which is how everyone’s first one sounds.'; seq.next(); } });
              L.on('frame', () => { if (seq.at === 0 && Math.abs(B.shown - A.shown) < 0.05) seq.next(); });
              L.on('start', (D, info) => {
                  if (D !== B) return;
                  if (seq.at === 0) { L.say('Match the tempo first, or they’ll gallop. Cue B.'); return; }
                  if (seq.at !== 1) return;
                  const ok = phrasedStart(info);
                  if (ok) seq.next(); else L.say(ok === null ? 'Play A first.' : `That was ${miss(info)}. Cue B and wait for the one.`);
              });
              L.on('input', (id, v) => {
                  if (seq.at === 2 && id === 'vol-b' && v >= 0.7) { if (B.eq.low <= -0.6) seq.next(); else L.say('Its low first: two basslines crowd.'); }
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
    done: 'You can be left alone with a pair of decks now, which is all any DJ is, at first.',
    bridge: {
        latin: '“Terraza” is the dembow one. Put it in the middle, where a room starts to loosen.',
        hiphop: 'Ten minutes is about three records. A good opening verse does about the same job.',
        pop: 'Three songs on the radio. Here it’s one long one, written with other people’s records.',
        rock: 'A three-song set at an open mic, except the songs never stop between.',
        house: 'About how long people give a DJ before deciding whether to stay.',
        none: 'Nobody is listening. The best possible condition for a first set.'
    },
    setup(L) { const { A, B } = Engine; L.prep(A, 0, {}); L.prep(B, 1, { fader: 0 }); },
    steps: [
        { t: 'That’s all of it.', s: 'Four records in the crate. Warmest first, driest last, so the room rises. And Sync, which matches tempo and beat in one press. You’ve earned it.',
          show: ['crate', 'sync', 'tempo-a', 'nudge-a', 'cue-a', 'stems-b'] },
        { t: 'Ten minutes.', s: 'The clock starts with the first record. The board keeps a quiet note.',
          task(L) {
              const { A, B } = Engine;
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
                      L.line = `Ten minutes: ${S.mix} mix${S.mix === 1 ? '' : 'es'}, ${S.ph} on the phrase, ${S.sil < 3 ? 'no silence' : Math.round(S.sil) + ' seconds of silence'}. You can be left alone with a pair of decks now, which is all any DJ is, at first.`;
                      L.pass('Time.');
                  }
              });
          } }
    ]
}
];
